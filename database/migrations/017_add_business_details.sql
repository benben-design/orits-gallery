-- ------------------------------------------------------------------ --
-- 017 - the seller's business number and address, on the site settings.
--
-- Israeli consumer law wants a shop to say who is selling: a name, an
-- identifying number and an address. The name is in the locale files. These
-- are the other two, edited by the artist at /admin/settings and shown on one
-- public page only, the terms.
--
-- No value is set here, and none may ever be: this repository is not where a
-- person's number and address live. All three start null, which means "not
-- provided", and the page then says nothing about them.
--
-- They are read by their own function (getBusinessDetails) and are left out of
-- the ordinary settings read on purpose: the public layout runs that one for
-- every page of the site.
--
-- ASCII only, like every migration here.
-- ------------------------------------------------------------------ --

begin;


alter table site_settings

  -- Nine digits: an Israeli identity number, a licensed dealer's number and a
  -- company number all share that shape. Text and not an integer, because a
  -- leading zero is part of the number. The check digit is verified at the
  -- boundary, in lib/data/settings-input.js, where a slipped key can be
  -- explained to her.
  add column business_number text
    constraint site_settings_business_number_nine_digits
      check (business_number ~ '^[0-9]{9}$'),

  add column business_address_he text
    constraint site_settings_business_address_he_not_blank
      check (btrim(business_address_he) <> ''),

  add column business_address_en text
    constraint site_settings_business_address_en_not_blank
      check (btrim(business_address_en) <> ''),

  -- Both languages or neither, as the About text is: an address on the Hebrew
  -- terms and none on the English ones would be two different statements of who
  -- the seller is.
  add constraint site_settings_business_address_both_languages
    check ((business_address_he is null) = (business_address_en is null));


commit;


-- ------------------------------------------------------------------ --
-- APPLYING THIS
--
-- Paste the whole file. It only adds nullable columns, so the code already
-- running carries on unchanged: it is safe to apply before the deploy that
-- reads them, and it has to be. Without it that build fails on the terms page,
-- naming this file.
--
-- Not safe to re-run - the columns already exist, which is the point.
-- ------------------------------------------------------------------ --
