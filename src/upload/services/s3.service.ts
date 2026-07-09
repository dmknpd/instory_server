import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
} from '@aws-sdk/client-s3';

@Injectable()
export class S3Service {
  private readonly s3: S3Client;
  private readonly bucket: string;
  private readonly cloudFrontDomain: string;
  private readonly logger = new Logger(S3Service.name);

  constructor(private readonly configService: ConfigService) {
    this.s3 = new S3Client({
      region: this.configService.getOrThrow<string>('AWS_REGION'),
      credentials: {
        accessKeyId: this.configService.getOrThrow<string>('AWS_ACCESS_KEY_ID'),
        secretAccessKey: this.configService.getOrThrow<string>(
          'AWS_SECRET_ACCESS_KEY',
        ),
      },
    });
    this.bucket = this.configService.getOrThrow<string>('AWS_BUCKET_NAME');
    this.cloudFrontDomain =
      this.configService.getOrThrow<string>('CLOUDFRONT_DOMAIN');
  }

  public async upload(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    try {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
        }),
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to upload s3://${this.bucket}/${key}: ${message}`,
      );
      throw new Error(`Failed to upload file to S3: ${message}`);
    }
  }

  public async download(key: string): Promise<Buffer> {
    try {
      const response = await this.s3.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );

      if (!response.Body) {
        throw new Error(`Empty body for key: ${key}`);
      }

      const byteArray = await response.Body.transformToByteArray();
      return Buffer.from(byteArray);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to download s3://${this.bucket}/${key}: ${message}`,
      );
      throw new Error(`Failed to download file from S3: ${message}`);
    }
  }

  public async delete(key: string): Promise<void> {
    try {
      await this.s3.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: key,
        }),
      );
    } catch (error) {
      if (
        error instanceof Error &&
        'Code' in error &&
        error.Code === 'NoSuchKey'
      ) {
        this.logger.warn(`S3 object not found, skipping delete: ${key}`);
        return;
      }
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `Failed to delete s3://${this.bucket}/${key}: ${message}`,
      );
      throw new Error(`Failed to delete file from S3: ${message}`);
    }
  }

  public async deleteFolder(prefix: string): Promise<void> {
    try {
      let isTruncated = true;
      let continuationToken: string | undefined;

      while (isTruncated) {
        const listResult = await this.s3.send(
          new ListObjectsV2Command({
            Bucket: this.bucket,
            Prefix: prefix,
            ContinuationToken: continuationToken,
          }),
        );

        const objects = listResult.Contents;
        if (objects && objects.length > 0) {
          await this.s3.send(
            new DeleteObjectsCommand({
              Bucket: this.bucket,
              Delete: {
                Objects: objects.map((obj) => ({ Key: obj.Key! })),
                Quiet: true,
              },
            }),
          );
        }

        isTruncated = listResult.IsTruncated ?? false;
        continuationToken = listResult.NextContinuationToken;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to delete S3 folder ${prefix}: ${message}`);
      throw new Error(`Failed to delete folder from S3: ${message}`);
    }
  }
}
