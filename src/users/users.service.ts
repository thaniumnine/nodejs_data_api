import { ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { JsonValue, User } from '../database/db.types';
import { sql } from 'kysely';
import { AuditLogService } from '../auditLogs/audit-log.service';
import type { Kysely } from 'kysely';
import type { DB } from '../database/db.types';

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService,
    private readonly auditLogService: AuditLogService,
  ) { }

  async findByEmail(email: string): Promise<User | undefined> {
    return this.database.db
      .selectFrom('users')
      .selectAll()
      .where('email', '=', email.toLowerCase())
      .executeTakeFirst();
  }

  async findActiveById(id: string): Promise<User | undefined> {
    return this.database.db
      .selectFrom('users')
      .selectAll()
      .where('id', '=', id)
      .where('is_active', '=', true)
      .executeTakeFirst();
  }

  async findOrganisationIdByName(
    name: string
  ): Promise<string | undefined> {
    const organisations = await this.database.db
      .selectFrom('organisations')
      .select(sql<string>`id::text`.as('id'))
      .where('name', '=', name)
      .execute();

    if (organisations.length !== 1) {
      return undefined;
    }

    return organisations[0].id;
  }

  async createUser(input: {
    email: string;
    passwordHash: string;
    displayName?: string;
    roles?: string[];
    orgRefIds?: string[];
  },
    audit?: {
      actorUserId: string;
      orgRefId: string;
    },): Promise<User> {
    try {
      const insertUser = (db: Kysely<DB>) =>
        db.insertInto('users')
          .values({
            email: input.email.toLowerCase(),
            password_hash: input.passwordHash,
            display_name: input.displayName ?? null,
            roles: sql<JsonValue>`
                    ${JSON.stringify(input.roles ?? [])}::jsonb
                `,
            org_ref_ids: input.orgRefIds ?? [],
          })
          .returningAll()
          .executeTakeFirstOrThrow();

      // Preserve existing user creation without organisation audit context.
      if (!audit) {
        return await insertUser(this.database.db);
      }

      return await this.database.db.transaction().execute(async trx => {
        const user = await insertUser(trx);

        await this.auditLogService.record(trx, {
          userId: audit.actorUserId,
          orgRefId: audit.orgRefId,
          action: 'CREATE_USER',
          actionInfo: {
            http_method: 'POST',
            created_user_id: user.id,
            roles: input.roles ?? [],
          },
        });

        return user;
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes('duplicate key')) {
        throw new ConflictException('A user with that email already exists');
      }
      throw error;
    }
  }

  async getUsersByOrganisation(orgRefId: string) {
    return this.database.db
      .selectFrom('users')
      .select([
        'id',
        'email',
        'display_name',
        'roles',
        'is_active',
        'created_at'
      ])
      .where(
        sql<boolean>`${orgRefId}::BIGINT = ANY(org_ref_ids)`
      )
      .orderBy('created_at', 'asc')
      .execute();
  }
}
