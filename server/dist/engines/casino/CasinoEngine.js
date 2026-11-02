"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CasinoEngine = exports.CASINO_PAYOUT = exports.CASINO_MAX_BET = exports.CASINO_MIN_BET = void 0;
const fair_1 = require("./fair");
const ItemDropManager_1 = require("../inventory/ItemDropManager");
exports.CASINO_MIN_BET = 10;
exports.CASINO_MAX_BET = 5000;
exports.CASINO_PAYOUT = 1.95;
class CasinoEngine {
    userManager;
    nonce = 0;
    constructor(userManager) {
        this.userManager = userManager;
    }
    // ---------- helpers ----------
    checkBet(amount) {
        if (!Number.isFinite(amount) || amount < exports.CASINO_MIN_BET)
            return `Cược tối thiểu ${exports.CASINO_MIN_BET} 🪙`;
        if (amount > exports.CASINO_MAX_BET)
            return `Cược tối đa ${exports.CASINO_MAX_BET} 🪙`;
        return null;
    }
    deduct(userId, amount, reason) {
        return this.userManager.deductBalance(userId, amount, reason);
    }
    credit(userId, amount, reason) {
        return this.userManager.addBalance(userId, amount, reason);
    }
    // ---------- Rock Paper Scissors (vs nhà cái, hòa hoàn tiền) ----------
    rpsBet(userId, choice, amount) {
        const err = this.checkBet(amount);
        if (err)
            return { success: false, message: err };
        if (!['rock', 'paper', 'scissors'].includes(choice))
            return { success: false, message: 'Chọn kéo, búa hoặc bao.' };
        const d = this.deduct(userId, amount, `RPS ${choice}`);
        if (!d.success)
            return { success: false, message: d.message || 'Không đủ số dư.' };
        const seeds = (0, fair_1.newSeeds)(undefined, ++this.nonce);
        const house = ['rock', 'paper', 'scissors'][Math.floor((0, fair_1.drawFloat)(seeds.serverSeed, seeds.clientSeed, seeds.nonce, 0) * 3)];
        const beats = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
        let outcome;
        let payout = 0;
        let newBalance = d.newBalance;
        let droppedItem;
        if (house === choice) {
            outcome = 'tie';
            payout = amount;
            newBalance = this.credit(userId, amount, 'RPS hòa hoàn tiền').newBalance;
        }
        else if (beats[choice] === house) {
            outcome = 'win';
            payout = Math.floor(amount * exports.CASINO_PAYOUT);
            newBalance = this.credit(userId, payout, 'RPS thắng').newBalance;
            const addRes = this.userManager.addItemToInventory(userId, (0, ItemDropManager_1.rollItemDrop)());
            if (addRes.success)
                droppedItem = addRes.item;
        }
        else {
            outcome = 'lose';
        }
        return { success: true, outcome, houseChoice: house, payout, newBalance, droppedItem, ...seeds };
    }
}
exports.CasinoEngine = CasinoEngine;
