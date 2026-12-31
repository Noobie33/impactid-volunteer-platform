import { Injectable } from "@nestjs/common";
import { DataSource, EntityManager, In } from "typeorm";
import { AuditLogEntity } from "@/modules/audit-log/entities/audit-log.entity";
import { PageDto, paginated } from "@/modules/audit-log/dto/audit-log.dto";
import { activeActor } from "@/modules/admin/access";
import { Role } from "@/common/enums/role.enum";
import { ProfileEntity } from "@/modules/user/entities/profile.entity";

export function appendAudit(
  manager: EntityManager,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  reason: string | null = null,
) {
  return manager.insert(AuditLogEntity, {
    actorId,
    action,
    targetType,
    targetId,
    reason,
  });
}
@Injectable()
export class AuditLogService {
  constructor(private readonly db: DataSource) {}
  async list(actorId: string, page: PageDto) {
    await activeActor(this.db.manager, actorId, Role.ADMINISTRATOR);
    const [rows, total] = await this.db.manager.findAndCount(AuditLogEntity, {
      order: { createdAt: "DESC", id: "DESC" },
      skip: (page.page - 1) * page.limit,
      take: page.limit,
    });
    const actorIds = [
      ...new Set(rows.map((r) => r.actorId).filter((id): id is string => Boolean(id))),
    ];
    const profiles =
      actorIds.length > 0
        ? await this.db.manager.findBy(ProfileEntity, { userId: In(actorIds) })
        : [];
    const profileMap = new Map(profiles.map((p) => [p.userId, p.displayName]));
    const enriched = rows.map((row) => ({
      ...row,
      actorName: (row.actorId ? profileMap.get(row.actorId) : null) ?? "System User",
    }));
    return paginated(enriched, total, page);
  }
}
