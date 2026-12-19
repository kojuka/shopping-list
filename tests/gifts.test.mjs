import test from "node:test";
import assert from "node:assert/strict";
import { changeTracking, giftCount, groupGifts, recipientBudget, summarize, taggedName, tracking, money } from "../src/gifts.ts";

test("a plan can exceed the budget without inflating recorded spending", () => {
  const rows = [
    { status: "bought", cost: 25 },
    { status: "bought", cost: 0 },
    { status: "planned", cost: 90 },
    { status: "idea", cost: 250 },
  ];
  const display = () => recipientBudget({budget: 100, ...summarize(rows)});
  assert.deepEqual(display(), {
    spending: "$25 / $100", planned: "$90 planned", overspent: false,
    overWithPlans: true, balance: "$15 over with plans",
  });
  rows[2].status = "bought";
  assert.deepEqual(display(), {
    spending: "$115 / $100", planned: null, overspent: true,
    overWithPlans: true, balance: "$15 over",
  });
});

test("only planned and purchased gifts use budget and count toward progress", () => {
  const items = [
    { status: "idea", cost: 100 },
    { status: "planned", cost: 3.45 },
    { status: "bought", cost: 10.1 },
    { status: "delayed", cost: 2.2 },
    { status: "wrapped", cost: 1 },
    { status: "shipped", cost: 0 },
  ];
  const totals = summarize(items);
  assert.deepEqual(totals, {planned:1, ideas:1, purchased:4, itemCount:5, unpriced:1, spent:13.3, committed:3.45});
  assert.equal(giftCount(totals), "4 of 5 gifts purchased");
  assert.equal(money(totals.spent), "$13.30");
  items[1].status = "bought";
  assert.equal(summarize(items).spent, 16.75);
  assert.equal(summarize(items).committed, 0);
});

test("stocking moves do not change gift or budget totals", () => {
  const rows = [
    { name: "Book", cost: 15, status: "bought" },
    { name: "[Stocking] Pen", cost: 4, status: "planned" },
    { name: "[Stocking] Other", cost: 0, status: "idea" },
  ];
  const before = summarize(rows);
  assert.equal(groupGifts(rows).stocking.itemCount, 1);
  rows[0].name = taggedName(rows[0].name, true);
  const { gifts, stocking } = groupGifts(rows);
  assert.equal(gifts.itemCount, 0);
  assert.equal(stocking.itemCount, 2);
  assert.equal(stocking.purchased, 1);
  assert.equal(stocking.ideas, 1);
  assert.deepEqual(summarize(rows),before);
  assert.equal(taggedName(rows[0].name,true), "[Stocking] Book");
  assert.equal(taggedName(rows[0].name,false), "Book");
});

test("delivery and wrapping preserve spending and notes", () => {
  let gift = { cost: 37, status:"bought", notes:"Keep the receipt" };
  for (const delivery of ["ordered","shipped","delayed","inHand"]) {
    gift = {...gift,...changeTracking(gift,{delivery})};
    assert.equal(tracking(gift).delivery,delivery);
    assert.equal(tracking(gift).notes,"Keep the receipt");
    assert.equal(summarize([gift]).spent,37);
  }
  gift = {...gift,...changeTracking(gift,{wrapped:true})};
  assert.equal(gift.status,"wrapped");
  assert.equal(tracking(gift).wrapped,true);
  gift = {...gift,...changeTracking(gift,{stage:"planned"})};
  assert.equal(gift.status,"planned");
  assert.equal(summarize([gift]).spent,0);
  assert.equal(summarize([gift]).committed,37);
});

test("Santa survives renames and stocking changes without counting twice", () => {
  const santa = { name: "[Santa] Bag", status: "bought", cost: 20 };
  const stocking = taggedName(santa.name, true);
  assert.equal(stocking, "[Stocking] [Santa] Bag");
  assert.equal(taggedName(stocking, false), santa.name);
  assert.equal(taggedName(stocking, true, false), "[Stocking] Bag");
  const group = groupGifts([{ ...santa, name: stocking }, { ...santa, status: "idea" }]);
  assert.equal(group.santa, "bought");
  assert.equal(group.gifts.itemCount, 0);
  assert.equal(group.stocking.itemCount, 1);
  assert.equal(groupGifts([{ ...santa, status: "planned" }]).santa, "planned");
  assert.equal(groupGifts([{ ...santa, status: "idea" }]).santa, "idea");
  assert.equal(groupGifts([{ ...santa, name: "Bag" }]).santa, undefined);
});
