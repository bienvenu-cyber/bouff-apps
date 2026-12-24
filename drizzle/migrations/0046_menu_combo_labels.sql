ALTER TABLE public.menu_items ADD COLUMN IF NOT EXISTS menu_combo_label text, ADD COLUMN IF NOT EXISTS menu_combo_rank smallint;
COMMENT ON COLUMN public.menu_items.menu_combo_label IS 'Nom du combo affiché dans « Nos combos » (menu papier) ; NULL = pas un combo du menu';
UPDATE public.menu_items SET menu_combo_label = 'Combo Classique', menu_combo_rank = 1 WHERE name = 'Classique';
UPDATE public.menu_items SET menu_combo_label = 'Combo Panini', menu_combo_rank = 2 WHERE name = 'Beef Melt';
UPDATE public.menu_items SET menu_combo_label = 'Combo Kebab bœuf', menu_combo_rank = 3 WHERE name = 'Kebab Bœuf';