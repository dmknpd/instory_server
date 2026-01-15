import {
  Repository,
  DeepPartial,
  FindOptionsWhere,
  ObjectLiteral,
  EntityManager,
} from 'typeorm';
import { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity.js';

export abstract class AbstractRepository<T extends ObjectLiteral> {
  constructor(protected readonly repository: Repository<T>) {}

  // --- CREATE ---
  public create(data: DeepPartial<T>): Promise<T> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  public save(entity: T): Promise<T> {
    return this.repository.save(entity);
  }

  // --- FIND ---
  public findOne(
    where: FindOptionsWhere<T>,
    relations?: string[],
  ): Promise<T | null> {
    return this.repository.findOne({ where, relations });
  }

  public findOneById(id: T['id'], relations?: string[]): Promise<T | null> {
    return this.repository.findOne({ where: { id }, relations });
  }

  // --- EXIST ---
  public isExists(where: FindOptionsWhere<T>): Promise<boolean> {
    return this.repository.existsBy(where);
  }

  public isExistsById(id: T['id']): Promise<boolean> {
    return this.repository.existsBy({ id });
  }

  // --- UPDATE ---
  public async update(
    id: T['id'],
    data: QueryDeepPartialEntity<T>,
  ): Promise<T | null> {
    await this.repository.update(id, data);

    return this.findOneById(id);
  }

  // --- DELETE ---
  public async delete(where: FindOptionsWhere<T>): Promise<void> {
    await this.repository.delete(where);
  }

  public async deleteById(id: T['id']): Promise<void> {
    await this.repository.delete(id);
  }

  public get manager(): EntityManager {
    return this.repository.manager;
  }

  public saveWithManager(manager: EntityManager, entity: T): Promise<T> {
    return manager.save(entity);
  }

  // --- Count ---
  public count(options?: { where?: FindOptionsWhere<T> }): Promise<number> {
    return this.repository.count(options);
  }
}
