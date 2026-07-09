# Instory Server — Agent Guide

> Architecture patterns, layers and conventions. For AI agents and developers.

---

## ⚠️ Critical Rules

- **NEVER use `any` type.** Always use explicit TypeScript types, `unknown` when truly uncertain, or properly defined generics. `any` is forbidden in all code.
- **NEVER commit code.** Do not run `git commit` or any commit-related commands. Only the user decides when and what to commit.
- **Use English for all code comments.** This applies to inline comments (`//` and `/* */`), JSDoc, and comments in `.ts` and `.md` files under `src/`.

---

## 1. Overall Architecture

**Stack:** NestJS 11 + TypeScript + PostgreSQL + TypeORM + Redis + BullMQ + JWT + AWS S3/CloudFront + Sharp + FFmpeg

**Infrastructure (docker-compose):** PostgreSQL (13), Adminer (DB GUI on :8080), MailHog (SMTP :1025, UI :8025), Redis (7).

```
┌────────────────────────────────────────────────────┐
│                    AppModule                       │
│  Global: ConfigModule, ValidationPipe, AllExFilter │
├────────────┬──────────┬──────────┬────────────────┤
│ UserModule │AuthModule│StoryModule│ UploadModule   │
│            │          │          │                │
│ controller │controller│controller│ services:      │
│ service    │service   │service   │  S3Service     │
│ repository │repository│repository│  Thumbnail     │
│            │JwtStrat  │processor │  SrcSet        │
│            │          │ MediaPrc │                │
├────────────┴──────────┴──────────┴────────────────┤
│  Infrastructure modules:                          │
│  DatabaseModule | RedisCacheModule | QueueModule  │
│  MailModule     | UploadModule                    │
└────────────────────────────────────────────────────┘
```

**Module-per-feature structure:**

```
src/
├── common/          # Shared: exceptions, filters, pipes, decorators, types, utils, AbstractRepository
├── database/        # TypeORM DataSource, migrations
├── cache/           # Redis caching (CacheService, CacheKeys, CACHE_TTL)
├── websocket/       # Socket.IO gateway, auth, WS response types
├── notification/    # Notification entity, service, controller, processor
├── queue/           # BullMQ queues (mail, upload, notification)
├── mail/            # MailerModule + MailService + MailProcessor
├── upload/          # S3 upload, thumbnail, srcSet, multer interceptors, validation pipe
├── user/
│   ├── entities/          # User
│   ├── repositories/      # UserRepository
│   ├── services/          # UserService
│   ├── controllers/       # UserController
│   ├── dtos/              # ChangePasswordDto
│   ├── auth/              # Auth sub-module (controller, services, guards, strategy, dtos, entities)
│   └── user.module.ts
└── story/
    ├── entities/          # Story, Page, Media, Comment
    ├── repositories/      # StoryRepository, PageRepository, MediaRepository, CommentRepository
    ├── services/          # StoryService, PageService, MediaService, CommentService
    ├── controllers/       # StoryController, PageController, CommentController
    ├── processors/        # MediaProcessingProcessor (thumbnail + srcSet generation)
    ├── dtos/              # CreateStoryDto, CreatePageDto, UpdatePageDto, CreateCommentDto, UpdateCommentDto
    └── story.module.ts
```

---

## 2. Layer Patterns

### 2.1 Controller Layer

**Pattern:** Thin controllers — validate, delegate to service, return response.

```ts
@Controller('stories')
@UseGuards(JwtAuthGuard)
@UseInterceptors(ClassSerializerInterceptor)
export class StoryController {
  constructor(private readonly storyService: StoryService) {}

  @Get()
  public async getStoriesPaginated(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('sortDir') sortDir: 'ASC' | 'DESC' = 'DESC',
    @Query('userId') userId?: number,
  ): Promise<PaginatedSuccessResponse<Story[]>> {
    const [stories, total] = await this.storyService.getStoriesPaginated(
      page,
      limit,
      sortDir,
      userId,
    );
    return {
      message: 'Stories fetched successfully',
      data: stories,
      pagination: { total, page, totalPages: Math.ceil(total / limit), limit },
    };
  }
}
```

**Key rules:**

- **Response types** from `src/common/types/success-response.ts`:
  - `SuccessResponse<T>` — `{ message, data? }`
  - `PaginatedSuccessResponse<T>` — `{ message, data, pagination }`
- **`@UseGuards(JwtAuthGuard)`** on every protected endpoint. `JwtAuthGuard extends AuthGuard('jwt')` from Passport.
- **`@UseInterceptors(ClassSerializerInterceptor)`** — enables `@Exclude()`/`@Expose()` on entity classes for serialization.
- **`@CurrentUser('id')`** — custom param decorator to extract `request.user.id`.
- **File uploads:** use `StorageFileInterceptor('fieldName')` or `StorageFilesInterceptor('fieldName', maxCount)` + `@UploadedFile` / `@UploadedFiles` + `MediaValidationPipe`.
- **DTO validation:** automatic via `GlobalValidationPipe` (whitelist, transform, implicit conversion, custom exceptionFactory).
- **All exceptions** are caught by `AllExceptionFilter` — formats to `{ message, errors? }`.

### 2.2 DTO Layer

```ts
// NestJS-style class-validator DTOs
import {
  IsNotEmpty,
  MaxLength,
  MinLength,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePageDto {
  @IsNotEmpty({ message: 'Title is required' })
  @MinLength(3, { message: 'Title must be at least 3 characters' })
  @MaxLength(100, { message: 'Title must be at most 100 characters' })
  @Type(() => String) // needed for query params
  title: string;

  @IsOptional()
  @MaxLength(2000)
  description?: string;

  @IsNotEmpty({ message: 'Order is required' })
  @IsNumber()
  @Type(() => Number) // enables implicit conversion from query/form-data
  order: number;
}
```

**Key rules:**

- Always provide custom error messages for `class-validator` decorators.
- Use `@Type(() => Number/String/Boolean)` for query parameters and form-data fields (enables implicit conversion).
- Use `@nestjs/mapped-types` `PartialType()` for update DTOs: `export class UpdatePageDto extends PartialType(CreatePageDto) {}`
- **Custom decorator** for password match: `@MatchPassword()` (uses `registerDecorator`).
- **Validation errors format:** `{ [field]: message }` (flat object, no nesting beyond dot-notation).

### 2.3 Entity Layer

```ts
@Entity('pages')
export class Page {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Story, (story) => story.pages, { onDelete: 'CASCADE' })
  story: Story;

  @OneToOne(() => Media, (media) => media.page, {
    cascade: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  media: Media;

  @OneToMany(() => Comment, (comment) => comment.page)
  comments: Comment[];
}
```

**Key rules:**

- `@Exclude()` on entity class and `@Expose()` on fields you want to expose (for `ClassSerializerInterceptor`). E.g., `User` entity excludes `password` and exposes `id`, `username`, `avatar`, `createdAt`.
- Timestamps: always use `timestamptz` (not `timestamp`).
- Relations: always specify `onDelete` behavior.
- `@JoinColumn()` goes on the owning side of `@OneToOne`.
- Cascade inserts use `{ cascade: true }` on the owning relation.

### 2.4 Repository Layer

**All repositories extend `AbstractRepository<T>`** from `src/common/repositories/abstract.repository.ts`.

```ts
@Injectable()
export class StoryRepository extends AbstractRepository<Story> {
  constructor(@InjectRepository(Story) repository: Repository<Story>) {
    super(repository);
  }

  // Custom queries go here
  public findStoryWithDetails(id: number) {
    return this.repository.findOne({
      where: { id },
      relations: ['author', 'pages', 'pages.media', 'parent', 'children'],
      order: { pages: { order: 'ASC' } },
    });
  }

  // Use EntityManager for transactional operations
  public async createStoryWithManager(
    manager: EntityManager,
    userId: number,
    isDraft?: boolean,
    parentId?: number,
  ): Promise<Story> {
    const newStory = manager.create(Story, {
      isDraft,
      author: { id: userId },
      parent: { id: parentId },
    });
    return manager.save(newStory);
  }
}
```

**AbstractRepository provides:** `create`, `save`, `findOne`, `findOneById`, `isExists`, `isExistsById`, `update`, `delete`, `deleteById`, `count`, `manager`, `saveWithManager`.

**Key rules:**

- Repositories are `@Injectable()` and registered as providers in the module.
- Custom queries that need transaction support accept `EntityManager` and use `manager.create()` / `manager.save()`.
- Complex queries use `createQueryBuilder` for flexibility.
- Paginated queries return `Promise<[T[], number]>` (tuple of items + total count).

### 2.5 Service Layer

Services contain business logic, orchestrate repositories and infrastructure.

```ts
@Injectable()
export class StoryService {
  constructor(
    private readonly repository: StoryRepository,
    private readonly pageService: PageService,
    private readonly mediaService: MediaService,
    private readonly cleanupQueueService: CleanupQueueService,
    private readonly cacheService: CacheService,
  ) {}

  public async createStory(userId: number, dto: CreateStoryDto, mediaFiles: Express.Multer.File[]) {
    const uploadedDirNames: string[] = [];

    try {
      const story = await this.repository.manager.transaction(async (manager) => {
        // 1. Create story
        const story = await this.createStoryWithManager(manager, userId, ...);
        // 2. Upload media files
        const uploadedMedia = await Promise.all(mediaFiles.map(...));
        // 3. Create pages with media
        await Promise.all(uploadedMedia.map(({ media }, index) => {
          return this.pageService.createPageWithManager(manager, story.id, { ... });
        }));
        return story;
      });

      // 4. Invalidate cache AFTER successful transaction
      await this.invalidateStoryList();
      if (parentId) await this.invalidateStory(parentId);

      return story;
    } catch (error) {
      // 5. Cleanup uploaded files on failure
      if (uploadedDirNames.length > 0) {
        await this.cleanupQueueService.deleteFolders(uploadedDirNames);
      }
      throw error;
    }
  }

  private validateOwnership(story: Story, userId: number) {
    if (story.author.id !== userId) {
      throw new ForbiddenException('Only the story author can perform this action');
    }
  }
}
```

**Key rules:**

- **Ownership checks** use a private `validateOwnership()` method with `ForbiddenException`.
- **Transactions** use `repository.manager.transaction(async (manager) => { ... })`. Always create/update entities within the transaction via `*WithManager` methods.
- **Cleanup on failure:** if files were uploaded before a DB error, enqueue cleanup via `cleanupQueueService.deleteFolders()`.
- **Cache invalidation after mutation:** use `cacheService.del()` for specific keys, `cacheService.delByPattern()` for list patterns.
- **Get-or-throw pattern:** `getByIdOrThrow(id, relations?)` returns entity or throws `NotFoundException`.
- **Never use `console.log`** — use NestJS `Logger` (`private readonly logger = new Logger(ServiceName.name)`).

### 2.6 Exception Layer (`src/common/exceptions/`)

**Custom exception hierarchy:**

```ts
// Base: takes message, statusCode, optional errors object
export abstract class AbstractException<T = undefined> extends HttpException {
  constructor(message: string, statusCode: HttpStatus, errors?: T) {
    super({ message, errors }, statusCode);
  }
}

// AlreadyExistsException — 409, auto-formats errors with field
export class AlreadyExistsException extends AbstractException<ValidationErrors> {
  constructor(resource: string, field?: string) {
    const message = `${resource} already exists`;
    const errors = field
      ? { [field]: `This ${field} is already taken` }
      : undefined;
    super(message, HttpStatus.CONFLICT, errors);
  }
}

// ValidationException — 400, takes ValidationErrors map
export class ValidationException extends AbstractException<ValidationErrors> {
  constructor(errors: ValidationErrors) {
    super('Validation failed', HttpStatus.BAD_REQUEST, errors);
  }
}
```

**Use these instead of raw `HttpException`.** Throw in services:

```ts
throw new AlreadyExistsException('User', 'email');
throw new ValidationException({ oldPassword: 'Old password is incorrect' });
throw new NotFoundException('Story not found'); // NestJS built-in is fine for 404
throw new ForbiddenException('Only the story author can perform this action');
```

### 2.7 Response Types (`src/common/types/`)

| Type                          | Use case                                                                    |
| ----------------------------- | --------------------------------------------------------------------------- |
| `SuccessResponse<T>`          | Single entity or action result (`{ message, data? }`)                       |
| `PaginatedSuccessResponse<T>` | Lists (`{ message, data, pagination: { total, page, totalPages, limit } }`) |
| `ExceptionResponse`           | Error responses (`{ message, errors? }`)                                    |
| `ValidationErrors`            | Key-value map `{ [field]: message }`                                        |
| `AuthRequest`                 | Extends Express Request with `user: RequestUser`                            |
| `RequestUser`                 | `{ id: number }`                                                            |

---

## 3. WebSocket

### 3.1 Response Format

WebSocket events follow the same `{ message, data }` envelope as REST responses (`SuccessResponse<T>`). This keeps frontend code consistent across HTTP and WS.

**Type:** `WsResponse<T>` from `src/websocket/types/ws-response.ts`:

```ts
interface WsResponse<T = undefined> {
  message: string;
  data?: T;
}
```

**Event names** are centralized in `WsEvents` (same file):

```ts
const WsEvents = {
  PING: 'ping',
  PONG: 'pong',
  NOTIFICATION_NEW: 'notification:new',
} as const;
```

**Examples:**

```ts
// Ping → Pong
// Client emits: 'ping'
// Server emits 'pong':
{ message: 'pong', data: { timestamp: 1719843200000 } }

// Notification
// Server emits 'notification:new' to user:{userId}:
{
  message: 'New notification',
  data: { id: 1, type: 'like', isRead: false, actor: {...}, story: {...}, createdAt: '...' }
}
```

**Rules:**

- Always use `WsEvents` constants instead of magic strings for event names.
- Always wrap WS payloads in `WsResponse<T>` — never emit raw objects.
- The `sendNotification(userId, notification)` method on `WebSocketGatewayService` handles both the room targeting and the envelope wrapping.

### 3.2 Gateway

`WebSocketGatewayService` (`src/websocket/websocket.gateway.ts`):

- Authenticates clients via JWT on connection (token from `handshake.auth.token` or `handshake.headers.token`).
- Joins each authenticated client to room `user:{userId}`.
- Use `this.wsGateway.sendNotification(userId, notification)` to push notifications — do NOT access `server.to().emit()` directly.

### 3.3 Socket Typing & Authentication State

Authentication state of a socket is not known at construction — it's determined inside `handleConnection`. To keep types honest, we use two layered types in `src/websocket/types/authenticated-socket.ts`:

```ts
// Base socket — at the entry of handleConnection the user is not yet present
export interface MySocket extends Socket {
  handshake: Socket['handshake'] & { auth: { token?: string } };
  data: { user?: RequestUser };
}

// Narrow type — after passing handleConnection the user is guaranteed to be present
export interface AuthenticatedSocket extends MySocket {
  data: { user: RequestUser };
}

// Type guard: narrows MySocket down to AuthenticatedSocket
export function isAuthenticated(
  client: MySocket,
): client is AuthenticatedSocket {
  return client.data.user !== undefined;
}
```

**Two lifecycle phases:**

| Phase         | Type                                          | Where                              | `data.user`                |
| ------------- | --------------------------------------------- | ---------------------------------- | -------------------------- |
| Connection    | `MySocket`                                    | `handleConnection` entry           | `RequestUser \| undefined` |
| Authenticated | `AuthenticatedSocket` (via `isAuthenticated`) | Event handlers, `handleDisconnect` | `RequestUser`              |

**Pattern in `handleConnection`** — assign user only after auth check:

```ts
public async handleConnection(client: MySocket): Promise<void> {
  const user = this.authService.authenticateClient(client);
  if (!user) {
    client.disconnect();
    return;
  }
  client.data.user = user;  // OK: user is RequestUser, the field accepts RequestUser | undefined
  // ...
}
```

**Pattern in event handlers** — guard narrows the type:

```ts
@SubscribeMessage(WsEvents.PING)
public handlePing(@ConnectedSocket() client: MySocket): void {
  if (!isAuthenticated(client)) {
    client.disconnect();
    return;
  }
  // type is narrowed to AuthenticatedSocket — `client.data.user.id` is `number`
  const userId = client.data.user.id;
  // ...
}
```

**Pattern in `handleDisconnect`** — guard with fallback (e.g. for sockets that never finished auth):

```ts
public handleDisconnect(client: MySocket): void {
  const userId = isAuthenticated(client) ? client.data.user.id : 'unknown';
  this.logger.log(`User ${userId} disconnected`);
}
```

**Why not make `user: RequestUser` non-optional in `MySocket`:**

- `handleConnection` is the only place where user is genuinely unknown.
- Forcing non-optional would require `client as MySocket` cast at the connection entry.
- The guard approach keeps types honest at the boundary and adds one line per handler — no casts, no `?.id` chains, no `user!` assertions.

### 3.4 Emitting to Users — `emitToUser` Wrapper Pattern

Never call `this.server.to().emit()` directly from services, processors, or controllers. All outbound WS messages go through the private `emitToUser` helper on `WebSocketGatewayService`, exposed via public typed wrappers (e.g. `sendNotification`).

**What `emitToUser` does (single point of responsibility):**

1. Looks up the human-readable `message` text from `WsMessages[event]` — **throws** if not configured (fail-loud, prevents silently shipping an unconfigured event).
2. Wraps the payload in the `WsResponse<T>` envelope (`{ message, data }`).
3. Runs `instanceToPlain(data, { excludeExtraneousValues: true })` so entity `@Expose()` / `@Exclude()` decorators are honored on emit (same behavior as `ClassSerializerInterceptor` on HTTP).
4. Targets the `user:{userId}` room.

**Implementation** (`src/websocket/websocket.gateway.ts`):

```ts
private emitToUser<T>(userId: number, event: WsEventName, data: T): void {
  const message = WsMessages[event];

  if (message === undefined) {
    throw new Error(`No message configured for WS event "${event}"`);
  }

  const payload: WsResponse<T> = {
    message,
    data: instanceToPlain(data, { excludeExtraneousValues: true }) as T,
  };

  this.server.to(`user:${userId}`).emit(event, payload);
}
```

**Public typed wrappers** — one per outbound event:

```ts
public sendNotification(userId: number, notification: Notification): void {
  this.emitToUser(userId, WsEvents.NOTIFICATION_NEW, notification);
}
```

**Adding a new outbound event:**

1. Add the event name to `WsEvents` in `src/websocket/types/ws-response.ts`.
2. Add its `message` text to `WsMessages` (same file) — keep types in sync, otherwise `emitToUser` throws at runtime.
3. Add a public method on `WebSocketGatewayService` that delegates to `emitToUser`.
4. Call that public method from the producer (e.g. `NotificationProcessor`).

**Rule:** Services and processors MUST NOT import or access `WebSocketGatewayService.server` directly. If you need a new event type, add a wrapper method — don't bypass the envelope, the serializer, or the room targeting.

---

## 4. Authentication & Authorization

### 4.1 Token System

**Dual-token pattern (JWT access + opaque refresh):**

- **Access token:** JWT, short-lived (15m by default), stored in `Authorization: Bearer <token>` header. Contains `{ sub: userId, username }`.
- **Refresh token:** JWT with `jti` claim. Hashed with bcrypt and stored in `user_refresh_tokens` table. Set as `httpOnly` cookie (`refreshToken`). Tracks device info (user-agent). One token per device.

**Refresh rotation:** On refresh, the old token is deleted, a new pair is generated. This prevents replay attacks.

**JWT Strategy** (`JwtStrategy extends PassportStrategy(Strategy)`):

```ts
// Extracts token from Authorization header, validates, returns RequestUser
public async validate(payload: JwtPayload): Promise<RequestUser | null> {
  const user = await this.userService.getById(payload.sub);
  if (!user) return null;
  return { id: user.id };
}
```

**Guard:**

- `JwtAuthGuard extends AuthGuard('jwt')` — protects routes.
- `IsOwnerGuard implements CanActivate` — checks `request.user.id === request.params.id`.

**`@CurrentUser('id')`** decorator extracts user from request after JWT validation.

### 4.2 Auth Flow

1. **Register** → creates user + email token → enqueues verification email → returns `{ message }`.
2. **Confirm email** → validates token → marks user confirmed.
3. **Login** → validates credentials → checks `user.confirmed` → generates token pair → sets `refreshToken` cookie → returns `{ accessToken }` in body.
4. **Refresh** → reads `refreshToken` cookie → rotates → sets new cookie → returns new `{ accessToken }`.
5. **Logout** → revokes refresh token → clears cookie.
6. **Logout All** → revokes all user's refresh tokens → clears cookie.
7. **Forgot password** → creates email token → enqueues reset email (silent if user not found).
8. **Reset password** → validates token → checks user confirmed → hashes and updates password.

---

## 5. Caching (`src/cache/`)

**Redis via `@nestjs/cache-manager` + `@keyv/redis`.**

```ts
// CacheKey factory
export const CacheKeys = {
  userDetail: (id: number) => `user:${id}` as const,
  storyList: (page: number, limit: number) =>
    `stories:list:p${page}:l${limit}` as const,
  storyDetail: (id: number) => `story:${id}` as const,
};

// TTL constants
export const CACHE_TTL = {
  STORIES_LIST: 30_000, // 30s
  STORY_DETAIL: 60_000, // 60s
  USER_DETAIL: 120_000, // 2min
};
```

**CacheService methods:**

- `get<T>(key)` — get cached value.
- `set(key, value, ttl?)` — set cache.
- `del(key)` — delete single key.
- `delByPattern(pattern)` — delete by Redis SCAN pattern (e.g., `stories:list:*`).
- `wrap<T>(key, factory, ttl?)` — get-or-set pattern, returns `{ data, fromCache }`.

**Usage pattern in services:**

```ts
// In queries — use wrap
const { data } = await this.cacheService.wrap<Story>(
  CacheKeys.storyDetail(id),
  () => this.repository.findStoryWithDetails(id),
  CACHE_TTL.STORY_DETAIL,
);

// After mutations — invalidate
await this.cacheService.del(CacheKeys.storyDetail(id));
await this.cacheService.delByPattern('stories:list:*');
```

**Always invalidate cache after mutations.** Use `delByPattern` for list endpoints because pagination creates multiple keys.

---

## 6. Queue System (`src/queue/`)

**BullMQ via `@nestjs/bullmq`.** Four queues: `mail`, `cleanup`, `notification`, `media-processing`.

### Mail Queue

- **Producer:** `MailQueueService` — `sendVerification(user, token)`, `sendPasswordReset(user, token)`.
- **Consumer:** `MailProcessor` (in `src/mail/processors/mail.processor.ts`) — calls `MailService.sendVerificationEmail()` / `sendPasswordResetEmail()`.

**Pattern:** Long-running email sending is always offloaded to queue:

```ts
// In AuthService
await this.mailQueueService.sendVerification(user, token);
// NOT: await this.mailService.sendVerificationEmail(user, token);
```

### Cleanup Queue

- **Producer:** `CleanupQueueService` — `deleteAvatar(path)`, `deleteFolders(dirPaths[])`.
- **Consumer:** `CleanupProcessor` (in `src/upload/processors/cleanup.processor.ts`) — calls `UploadService.deleteFile()` / `deleteManyFolders()`.

**Pattern:** S3 cleanup is always offloaded to queue. This prevents slowing down the HTTP response.

### Notification Queue

- **Producer:** `NotificationQueueService` — `addLikeNotification(recipientId, actorId, storyId)`, `addCommentNotification(...)`, `addStoryReplyNotification(...)`.
- **Consumer:** `NotificationProcessor` (in `src/notification/processors/notification.processor.ts`) — persists to DB + emits via `WebSocketGatewayService.sendNotification()`.

**Pattern:** Services fire-and-forget via queue to avoid coupling with notification logic.

### Media Processing Queue

- **Producer:** `MediaProcessingQueueService` — `addMediaProcessing({ mediaId })`.
- **Consumer:** `MediaProcessingProcessor` (in `src/story/processors/media-processing.processor.ts`) — downloads original from S3, generates thumbnail (Sharp/FFmpeg) + srcSet variants (Sharp), uploads results, updates Media record.

**Pattern:** After creating a story (or replacing media), the original file is uploaded synchronously inside the DB transaction. Thumbnail and srcSet generation is deferred to this queue — the API returns immediately with the original as fallback. The processor uses `MediaRepository` for reads and `MediaService.updateMedia()` for writes. Logs success with thumbnail + variant count on completion.

### Queue Configuration

```ts
BullModule.forRootAsync({
  connection: { host: REDIS_HOST, port: REDIS_PORT },
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 50,
    removeOnFail: 100,
  },
}),
```

---

## 7. File Upload (`src/upload/`)

### Upload Flow

1. **Multer interceptor** (`StorageFileInterceptor`) reads file into `memoryStorage()` (buffer).
2. **Validation pipe** (`MediaValidationPipe`) checks file size, MIME type (image/video for media, image only for avatar).
3. **Controller** receives `Express.Multer.File` (or array).
4. **Service** calls `UploadService.saveOriginal()` or `saveAvatar()`.

### UploadService.saveOriginal(file, userId)

Uploads only the original file to S3 synchronously. Thumbnail and srcSet are generated asynchronously via the `media-processing` queue.

```
1. Generate unique dirName: user-{userId}/media/{uuid}/
2. Upload original to S3
3. Return { originalKey, dirName }
```

After the transaction commits, `StoryService` enqueues a `MediaProcessingQueueService.addMediaProcessing({ mediaId })` job. The `MediaProcessingProcessor` then:

```
1. Read Media from DB → get path, type, dirName
2. Download original from S3
3. Generate thumbnail (Sharp for images, FFmpeg frame + Sharp for videos)
4. If IMAGE: generate srcSet variants (480w, 768w, 1200w WebP)
5. Upload thumbnail + srcSet variants to S3
6. Update Media record: thumbnail, srcSet
```

**Frontend fallback:** while processing, `Media.thumbnail` is null — frontend displays the original file. On the next GET request after processing completes, the thumbnail is available.

### S3Service

- `upload(key, buffer, contentType)` — PutObject to S3.
- `download(key)` — GetObject from S3, returns Buffer.
- `delete(key)` — DeleteObject, skips if NoSuchKey.
- `deleteFolder(prefix)` — ListObjectsV2 + DeleteObjects (handles pagination).

### ThumbnailService

- **Images:** Sharp resize → WebP (400px width, 80% quality).
- **Videos:** FFmpeg seek to 5s (or 0s if duration < 5s), extract frame → Sharp resize to WebP.

### SrcSetService

- Generates multiple widths (480, 768, 1200) as WebP. Stored as JSON array `[{ key, width }]` in Media entity.

### Media Entity

- `path` — S3 key for the original file.
- `dirName` — S3 folder prefix (`user-{id}/media/{uuid}`). All files for a media share this prefix. Stored explicitly to avoid repeated `substring` computation.
- `thumbnail` — S3 key for thumbnail (nullable, set by `MediaProcessingProcessor`).
- `srcSet` — JSON array of `{ key, width }` for responsive images (nullable, set by `MediaProcessingProcessor`).

---

## 8. Database (`src/database/`)

- **TypeORM** with PostgreSQL.
- **DataSource** configured in `datasource.ts`, used by `DatabaseModule` via `TypeOrmModule.forRoot(dataSourceOptions)`.
- **Migrations:** generated via `npm run migration:generate`, stored in `src/database/migrations/`.
- **Synchronize: false** in production config.
- **Entities loaded from** `dist/**/*.entity{.ts,.js}`.

---

## 9. Global Infrastructure

### main.ts

```ts
const app = await NestFactory.create<NestExpressApplication>(AppModule);
app.enableCors({ origin: [FRONTEND_URL], credentials: true });
app.use(cookieParser());
await app.listen(PORT ?? 3000);
```

### Global pipes & filters (registered in AppModule)

- **`GlobalValidationPipe`** — whitelist + transform + implicit conversion + custom exceptionFactory that formats class-validator errors to `{ [field]: message }`.
- **`AllExceptionFilter`** (@Catch()) — catches all exceptions:
  - HttpException → `{ message, errors? }`
  - Unknown → logs error → `{ message: 'Internal server error' }`

### Decorators

- `@CurrentUser('id')` — extract `request.user.id` (or any key) after JWT guard.
- `@MatchPassword()` — class-validator decorator for confirm password.

### Utils

- `parseDuration(duration: TimeUnit): number` — converts `"15m"`, `"7d"`, `"30s"` to milliseconds.

---

## 10. Entity Relationships Diagram

```
User ──1:N──▶ Story (author)
User ──1:N──▶ Comment (user)
User ──1:N──▶ UserRefreshToken (user)

Story ──1:N──▶ Page (story)
Story ──1:N──▶ Story (parent → children)  // self-referencing

Page ──1:1──▶ Media (page)
Page ──1:N──▶ Comment (page)

Media — standalone entity, 1:1 with Page
```

**Key cascades:**

- Delete User → cascade delete stories, set null comments, cascade delete tokens.
- Delete Story → cascade delete pages, media via pages.
- Delete Page → cascade delete media.

---

## 11. How to Add a New Feature (Step by Step)

### Example: Adding "Story Likes"

**1. Entity** — `src/story/entities/like.entity.ts`:

```ts
@Entity('likes')
export class Like {
  @PrimaryGeneratedColumn() id: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt: Date;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) user: User;
  @ManyToOne(() => Story, { onDelete: 'CASCADE' }) story: Story;
  @Column({ type: 'boolean', default: true }) isActive: boolean;
}
```

**2. Repository** — `src/story/repositories/like.repository.ts`:

```ts
@Injectable()
export class LikeRepository extends AbstractRepository<Like> {
  constructor(@InjectRepository(Like) repo: Repository<Like>) {
    super(repo);
  }
}
```

**3. DTO** — `src/story/dtos/like.dto.ts`:

```ts
export class ToggleLikeDto {
  @IsNotEmpty() @IsNumber() @Type(() => Number) storyId: number;
}
```

**4. Service** — `src/story/services/like.service.ts`:

```ts
@Injectable()
export class LikeService {
  constructor(private readonly repository: LikeRepository) {}

  async toggleLike(userId: number, storyId: number) { ... }
  async getLikeCount(storyId: number): Promise<number> { ... }
}
```

**5. Controller** — `src/story/controllers/like.controller.ts`:

```ts
@Controller('stories/:storyId/like')
@UseGuards(JwtAuthGuard)
export class LikeController {
  constructor(private readonly likeService: LikeService) {}

  @Post()
  async toggle(
    @Param('storyId') storyId: number,
    @CurrentUser('id') userId: number,
  ) {
    const result = await this.likeService.toggleLike(userId, storyId);
    return { message: 'Like toggled', data: result };
  }
}
```

**6. Register in module** — `src/story/story.module.ts`:

```ts
TypeOrmModule.forFeature([..., Like]),
controllers: [..., LikeController],
providers: [..., LikeService, LikeRepository],
```

---

## 12. Checklist for New Code

- [ ] Entity defined with proper columns, relations, `onDelete` behavior.
- [ ] Repository extends `AbstractRepository<T>`, registered as provider.
- [ ] DTO uses `class-validator` decorators with custom messages. `@Type(() => Number/String/Boolean)` for query params.
- [ ] Update DTO uses `PartialType(CreateDto)` from `@nestjs/mapped-types`.
- [ ] Controller has `@UseGuards(JwtAuthGuard)` if protected.
- [ ] Controller has `@UseInterceptors(ClassSerializerInterceptor)` if returning entities directly.
- [ ] Service uses `getByIdOrThrow` — never assume entity exists without checking.
- [ ] Service validates ownership with `validateOwnership()` for mutations on owned resources.
- [ ] Transactions via `manager.transaction()` for multi-step operations involving DB.
- [ ] File cleanup on failure via `cleanupQueueService` (queue, not inline).
- [ ] Cache invalidated after mutations (`del` for detail, `delByPattern` for lists).
- [ ] Email sending offloaded to `mailQueueService` (never direct).
- [ ] Custom error messages in all class-validator decorators.
- [ ] Custom exceptions (`AlreadyExistsException`, `ValidationException`) instead of raw `HttpException`.
- [ ] Response follows `SuccessResponse<T>` / `PaginatedSuccessResponse<T>` format.
- [ ] Controller, service, repository registered in the module.
- [ ] Entity registered in `TypeOrmModule.forFeature([...])`.
