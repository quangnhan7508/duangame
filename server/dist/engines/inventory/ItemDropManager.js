"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.rollItemDrop = rollItemDrop;
const crypto_1 = __importDefault(require("crypto"));
const CATALOG = [
    // Common
    { itemId: 'lucky_card', name: 'Lá Bài May Mắn', rarity: 'white', minValue: 40, maxValue: 90, icon: '🎴' },
    { itemId: 'cat_paw', name: 'Dấu Chân Mèo', rarity: 'white', minValue: 40, maxValue: 90, icon: '🐾' },
    { itemId: 'loose_coin', name: 'Xu Lẻ', rarity: 'white', minValue: 40, maxValue: 90, icon: '🪙' },
    { itemId: 'paper_scrap', name: 'Mảnh Giấy Vụn', rarity: 'white', minValue: 40, maxValue: 90, icon: '📄' },
    // Rare
    { itemId: 'mini_bomb', name: 'Mèo Nổ Mini', rarity: 'blue', minValue: 180, maxValue: 320, icon: '💣' },
    { itemId: 'hidden_card', name: 'Bài Úp Bí Ẩn', rarity: 'blue', minValue: 180, maxValue: 320, icon: '🃏' },
    { itemId: 'golden_hand', name: 'Bàn Tay Vàng', rarity: 'blue', minValue: 180, maxValue: 320, icon: '✌️' },
    { itemId: 'lucky_dice', name: 'Xúc Xắc May Mắn', rarity: 'blue', minValue: 180, maxValue: 320, icon: '🎲' },
    // Epic
    { itemId: 'royal_cat', name: 'Mèo Hoàng Gia', rarity: 'purple', minValue: 900, maxValue: 1600, icon: '🐱' },
    { itemId: 'rainbow_card', name: 'Bài Cầu Vồng', rarity: 'purple', minValue: 900, maxValue: 1600, icon: '🌈' },
    { itemId: 'win_streak', name: 'Chuỗi Thắng', rarity: 'purple', minValue: 900, maxValue: 1600, icon: '🔥' },
    // Legendary
    { itemId: 'master_crown', name: 'Vương Miện Cao Thủ', rarity: 'red', minValue: 4000, maxValue: 8000, icon: '👑' },
    { itemId: 'ultimate_bomb', name: 'Mèo Nổ Tối Thượng', rarity: 'red', minValue: 4000, maxValue: 8000, icon: '💥' },
    // Mythic
    { itemId: 'omnideck_cup', name: 'Cúp OmniDeck', rarity: 'gold', minValue: 18000, maxValue: 35000, icon: '🏆' },
    { itemId: 'legendary_deck', name: 'Bộ Bài Huyền Thoại', rarity: 'gold', minValue: 18000, maxValue: 35000, icon: '✨' },
];
const RARITY_WEIGHTS = [
    { rarity: 'white', weight: 55 },
    { rarity: 'blue', weight: 27 },
    { rarity: 'purple', weight: 12 },
    { rarity: 'red', weight: 5 },
    { rarity: 'gold', weight: 1 },
];
function rollItemDrop() {
    const totalWeight = RARITY_WEIGHTS.reduce((sum, r) => sum + r.weight, 0);
    let roll = crypto_1.default.randomInt(0, totalWeight);
    let rarity = 'white';
    for (const entry of RARITY_WEIGHTS) {
        if (roll < entry.weight) {
            rarity = entry.rarity;
            break;
        }
        roll -= entry.weight;
    }
    const pool = CATALOG.filter((item) => item.rarity === rarity);
    const template = pool[crypto_1.default.randomInt(0, pool.length)];
    const value = crypto_1.default.randomInt(template.minValue, template.maxValue + 1);
    return {
        itemId: template.itemId,
        name: template.name,
        rarity: template.rarity,
        value,
        icon: template.icon,
    };
}
