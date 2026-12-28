'use strict';

/**
 * Canonical Homepage & Merchandising Section Keys for DWARKESH CLOTHING & SHOES.
 * Admins can assign ANY product to one or more exact sections based on
 * launch, performance, department, or campaign priority.
 */
const CANONICAL_DISPLAY_SECTIONS = [
  { key: 'featured',          label: 'Featured Collection',  shortLabel: 'Featured',       group: 'Homepage',  bg: '#FEF9C3', text: '#854D0E' },
  { key: 'trending',          label: 'Trending Now',         shortLabel: 'Trending',       group: 'Homepage',  bg: '#FEE2E2', text: '#991B1B' },
  { key: 'new_arrivals',      label: 'New Arrivals',         shortLabel: 'New Launch',     group: 'Homepage',  bg: '#DCFCE7', text: '#166534' },
  { key: 'bestsellers',       label: 'Best Sellers',         shortLabel: 'Best Seller',    group: 'Homepage',  bg: '#E0E7FF', text: '#3730A3' },
  { key: 'offers',            label: 'Offers & Deals',       shortLabel: 'Offer',          group: 'Homepage',  bg: '#FFEDD5', text: '#9A3412' },
  { key: 'footwear_featured', label: 'Footwear Spotlight',   shortLabel: 'Shoes Spotlight',group: 'Footwear',  bg: '#0F2A47', text: '#D4B46A' },
  { key: 'footwear_new',      label: 'New Footwear Launch',  shortLabel: 'New Shoes',      group: 'Footwear',  bg: '#E7EEF5', text: '#0F2A47' },
  { key: 'footwear_trending', label: 'Trending Footwear',    shortLabel: 'Trending Shoes', group: 'Footwear',  bg: '#F6EFE0', text: '#8E6E2F' },
  { key: 'men_spotlight',     label: "Men's Spotlight",      shortLabel: 'Men Edit',       group: 'Segment',   bg: '#DBEAFE', text: '#1E40AF' },
  { key: 'women_spotlight',   label: "Women's Spotlight",    shortLabel: 'Women Edit',     group: 'Segment',   bg: '#FCE7F3', text: '#9D174D' },
  { key: 'casual_edit',       label: 'Casual & Everyday',    shortLabel: 'Casual',         group: 'Occasion',  bg: '#F3F4F6', text: '#1F2937' },
  { key: 'formal_edit',       label: 'Formal & Office',      shortLabel: 'Formal',         group: 'Occasion',  bg: '#E2E8F0', text: '#0F172A' },
  { key: 'sports_edit',       label: 'Sports & Active',      shortLabel: 'Sports',         group: 'Occasion',  bg: '#CCFBF1', text: '#115E59' },
  { key: 'ethnic_festive',    label: 'Ethnic & Wedding',     shortLabel: 'Ethnic/Wedding', group: 'Occasion',  bg: '#FEF3C7', text: '#92400E' },
];

const normalizeSections = (input) => {
  if (input === undefined || input === null) return [];
  let arr = input;
  if (typeof arr === 'string') {
    try { arr = JSON.parse(arr); } catch { arr = arr.split(','); }
  }
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map((s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')).filter(Boolean))];
};

module.exports = { CANONICAL_DISPLAY_SECTIONS, normalizeSections };
