import { UserManager } from '../../auth/UserManager';
import type { InventoryItem } from '../../auth/UserManager';
import { drawFloat, newSeeds } from './fair';
import { rollItemDrop } from '../inventory/ItemDropManager';

export const CASINO_MIN_BET = 10;
export const CASINO_MAX_BET = 5000;
export const CASINO_PAYOUT = 1.95;

export type RpsChoice = 'rock' | 'paper' | 'scissors';

export class CasinoEngine {
  private userManager: UserManager;
  private nonce = 0;

  constructor(userManager: UserManager) {
    this.userManager = userManager;
  }

  // ---------- helpers ----------
  private checkBet(amount: number): string | null {
    if (!Number.isFinite(amount) || amount < CASINO_MIN_BET) return `Cược tối thiểu ${CASINO_MIN_BET} 🪙`;
    if (amount > CASINO_MAX_BET) return `Cược tối đa ${CASINO_MAX_BET} 🪙`;
    return null;
  }

  private deduct(userId: string, amount: number, reason: string) {
    return (this.userManager as any).deductBalance(userId, amount, reason);
  }

  private credit(userId: string, amount: number, reason: string) {
    return (this.userManager as any).addBalance(userId, amount, reason);
  }

  // ---------- Rock Paper Scissors (vs nhà cái, hòa hoàn tiền) ----------
  public rpsBet(userId: string, choice: RpsChoice, amount: number) {
    const err = this.checkBet(amount);
    if (err) return { success: false, message: err };
    if (!['rock', 'paper', 'scissors'].includes(choice)) return { success: false, message: 'Chọn kéo, búa hoặc bao.' };
    const d = this.deduct(userId, amount, `RPS ${choice}`);
    if (!d.success) return { success: false, message: d.message || 'Không đủ số dư.' };

    const seeds = newSeeds(undefined, ++this.nonce);
    const house: RpsChoice = (['rock', 'paper', 'scissors'] as RpsChoice[])[
      Math.floor(drawFloat(seeds.serverSeed, seeds.clientSeed, seeds.nonce, 0) * 3)
    ];
    const beats: Record<RpsChoice, RpsChoice> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
    let outcome: 'win' | 'lose' | 'tie';
    let payout = 0;
    let newBalance = d.newBalance;
    let droppedItem: InventoryItem | undefined;
    if (house === choice) {
      outcome = 'tie';
      payout = amount;
      newBalance = this.credit(userId, amount, 'RPS hòa hoàn tiền').newBalance;
    } else if (beats[choice] === house) {
      outcome = 'win';
      payout = Math.floor(amount * CASINO_PAYOUT);
      newBalance = this.credit(userId, payout, 'RPS thắng').newBalance;
      const addRes = this.userManager.addItemToInventory(userId, rollItemDrop());
      if (addRes.success) droppedItem = addRes.item;
    } else {
      outcome = 'lose';
    }
    return { success: true, outcome, houseChoice: house, payout, newBalance, droppedItem, ...seeds };
  }
}
