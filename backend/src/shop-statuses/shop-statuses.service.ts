import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import fsSync from 'fs';
import path from 'path';

const resolveDataFile = (fileName: string) => {
  const pBackend = path.join(process.cwd(), 'backend', 'data', fileName);
  if (fsSync.existsSync(pBackend)) return pBackend;
  const pData = path.join(process.cwd(), 'data', fileName);
  if (fsSync.existsSync(pData)) return pData;
  return pBackend;
};

const STATUSES_FILE = resolveDataFile('shop-statuses.json');
const LEAD_STATUS_FILE = resolveDataFile('lead-status.json');
const TENANT_USERS_FILE = resolveDataFile('tenant-users.json');

export interface StatusItem {
  name: string;
  rank: number;
  used?: number;
}

const DEFAULT_STATUSES: StatusItem[] = [
  { name: 'Contacted', rank: 1 },
  { name: 'Booked', rank: 2 },
  { name: 'Lead Success', rank: 3 },
];

@Injectable()
export class ShopStatusesService {
  private async readAllShopStatuses(): Promise<Record<string, StatusItem[]>> {
    try {
      if (fsSync.existsSync(STATUSES_FILE)) {
        const raw = await fs.readFile(STATUSES_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // fallback
    }
    return {};
  }

  private async writeAllShopStatuses(data: Record<string, StatusItem[]>): Promise<void> {
    try {
      await fs.mkdir(path.dirname(STATUSES_FILE), { recursive: true });
      await fs.writeFile(STATUSES_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to write shop-statuses.json:', err);
    }
  }

  private async getLeadUsageCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    try {
      if (fsSync.existsSync(LEAD_STATUS_FILE)) {
        const raw = await fs.readFile(LEAD_STATUS_FILE, 'utf8');
        const parsed: Record<string, string> = JSON.parse(raw);
        for (const st of Object.values(parsed)) {
          if (st) {
            const key = st.trim().toLowerCase();
            counts[key] = (counts[key] || 0) + 1;
          }
        }
      }
    } catch {
      // fallback
    }
    return counts;
  }

  private resolveShopKey(email?: string): string {
    if (!email || !email.trim()) return 'default';
    const cleanEmail = email.trim().toLowerCase();

    // Check if staff user, map to owner
    try {
      if (fsSync.existsSync(TENANT_USERS_FILE)) {
        const raw = fsSync.readFileSync(TENANT_USERS_FILE, 'utf8');
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const staff = list.find((u: any) => (u.email || '').toLowerCase() === cleanEmail);
          if (staff && staff.shopOwnerEmail) {
            return staff.shopOwnerEmail.toLowerCase();
          }
        }
      }
    } catch {
      // ignore
    }

    return cleanEmail;
  }

  private normalizeRanks(list: StatusItem[]): StatusItem[] {
    return list.map((item, idx) => ({
      name: item.name,
      rank: idx + 1,
    }));
  }

  async getStatuses(email?: string): Promise<StatusItem[]> {
    const shopKey = this.resolveShopKey(email);
    const all = await this.readAllShopStatuses();
    let shopStatuses = all[shopKey];

    if (!shopStatuses || !Array.isArray(shopStatuses) || shopStatuses.length === 0) {
      shopStatuses = all['default'] || DEFAULT_STATUSES;
      // Auto-initialize for this shop key
      all[shopKey] = this.normalizeRanks(shopStatuses);
      await this.writeAllShopStatuses(all);
      shopStatuses = all[shopKey];
    }

    const usages = await this.getLeadUsageCounts();
    return this.normalizeRanks(shopStatuses).map((s) => ({
      name: s.name,
      rank: s.rank,
      used: usages[s.name.trim().toLowerCase()] || 0,
    }));
  }

  async addStatus(email: string, name: string, rank?: number): Promise<StatusItem[]> {
    const cleanName = (name || '').trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      throw new BadRequestException('Status name must have at least 2 characters');
    }

    const shopKey = this.resolveShopKey(email);
    const all = await this.readAllShopStatuses();
    const current = (all[shopKey] && all[shopKey].length > 0) ? all[shopKey] : (all['default'] || DEFAULT_STATUSES);

    const exists = current.some((s) => s.name.toLowerCase() === cleanName.toLowerCase());
    if (exists) {
      throw new BadRequestException(`Status "${cleanName}" already exists`);
    }

    const targetRank = (rank !== undefined && rank !== null && rank >= 1) ? Math.min(rank, current.length + 1) : current.length + 1;

    const updated = [...current];
    updated.splice(targetRank - 1, 0, { name: cleanName, rank: targetRank });

    const normalized = this.normalizeRanks(updated);
    all[shopKey] = normalized;
    await this.writeAllShopStatuses(all);

    const usages = await this.getLeadUsageCounts();
    return normalized.map((s) => ({
      name: s.name,
      rank: s.rank,
      used: usages[s.name.trim().toLowerCase()] || 0,
    }));
  }

  async moveStatus(email: string, name: string, newRank: number): Promise<StatusItem[]> {
    const cleanName = (name || '').trim();
    const shopKey = this.resolveShopKey(email);
    const all = await this.readAllShopStatuses();
    const current = (all[shopKey] && all[shopKey].length > 0) ? all[shopKey] : (all['default'] || DEFAULT_STATUSES);

    const itemIndex = current.findIndex((s) => s.name.toLowerCase() === cleanName.toLowerCase());
    if (itemIndex === -1) {
      throw new NotFoundException(`Status "${cleanName}" not found`);
    }

    const item = current[itemIndex];
    const remaining = current.filter((_, idx) => idx !== itemIndex);
    const targetRank = Math.max(1, Math.min(newRank, current.length));

    remaining.splice(targetRank - 1, 0, item);
    const normalized = this.normalizeRanks(remaining);
    all[shopKey] = normalized;
    await this.writeAllShopStatuses(all);

    const usages = await this.getLeadUsageCounts();
    return normalized.map((s) => ({
      name: s.name,
      rank: s.rank,
      used: usages[s.name.trim().toLowerCase()] || 0,
    }));
  }

  async removeStatus(email: string, name: string): Promise<StatusItem[]> {
    const cleanName = (name || '').trim();
    const shopKey = this.resolveShopKey(email);
    const all = await this.readAllShopStatuses();
    const current = (all[shopKey] && all[shopKey].length > 0) ? all[shopKey] : (all['default'] || DEFAULT_STATUSES);

    const itemIndex = current.findIndex((s) => s.name.toLowerCase() === cleanName.toLowerCase());
    if (itemIndex === -1) {
      throw new NotFoundException(`Status "${cleanName}" not found`);
    }

    // Check usage
    const usages = await this.getLeadUsageCounts();
    const usedCount = usages[cleanName.toLowerCase()] || 0;
    if (usedCount > 0) {
      throw new BadRequestException(`Cannot delete "${cleanName}" because it is currently used by ${usedCount} lead(s)`);
    }

    if (current.length <= 1) {
      throw new BadRequestException('At least one status is required');
    }

    const filtered = current.filter((_, idx) => idx !== itemIndex);
    const normalized = this.normalizeRanks(filtered);
    all[shopKey] = normalized;
    await this.writeAllShopStatuses(all);

    return normalized.map((s) => ({
      name: s.name,
      rank: s.rank,
      used: usages[s.name.trim().toLowerCase()] || 0,
    }));
  }
}
