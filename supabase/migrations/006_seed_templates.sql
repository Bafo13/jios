-- ============================================================
-- JIOS Phase 1 — Migration 006: Seed Default Templates
-- Creates system-level service templates (org_id = NULL means
-- they are available to all organisations as defaults).
-- 15 service templates + 4 factory templates
-- 4 universal tasks (is_universal = true) on each template
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- HELPER: Insert templates and capture their UUIDs
-- We use a DO block to keep the UUIDs for the task seeding below
-- ─────────────────────────────────────────────────────────────
DO $$
DECLARE
  -- Service template IDs
  t_kitchen          UUID;
  t_bedroom_bic      UUID;
  t_bathroom         UUID;
  t_full_reno        UUID;
  t_painting         UUID;
  t_waterproofing    UUID;
  t_tiling           UUID;
  t_roofing          UUID;
  t_shopfitting      UUID;
  t_plumbing         UUID;
  t_electrical       UUID;
  t_rope_access      UUID;
  t_steel_fab        UUID;
  t_solar            UUID;
  t_cctv             UUID;
  -- Factory template IDs
  t_factory_kitchen  UUID;
  t_factory_bic      UUID;
  t_factory_vanity   UUID;
  t_factory_shop     UUID;
BEGIN

  -- ── 1. KITCHEN RENOVATION ──────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('kitchen_renovation', 'Kitchen Renovation — Full Install', true)
    RETURNING id INTO t_kitchen;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    -- 4 Universal tasks (appear on every template)
    (t_kitchen, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_kitchen, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_kitchen, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_kitchen, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    -- Template-specific tasks
    (t_kitchen, 'Strip Existing Kitchen', 'Remove existing cabinets, countertops, appliances and plumbing fixtures. Photograph and catalogue any items to be retained.', 4.0, 10, false),
    (t_kitchen, 'Rough-In Plumbing', 'Install new water supply lines and waste pipes per drawing. Pressure test before closing walls.', 3.0, 20, false),
    (t_kitchen, 'Rough-In Electrical', 'Install conduit, DB circuits and sockets per layout. Get sign-off from nominated electrician before covering.', 3.0, 25, false),
    (t_kitchen, 'Wall & Floor Preparation', 'Fill, level and waterproof walls and floor in wet areas. Allow cure time per manufacturer spec.', 4.0, 30, false),
    (t_kitchen, 'Tile Installation (if applicable)', 'Lay tiles to splashback and floor areas per layout. Maintain consistent grout joints. Protect during curing.', 6.0, 35, false),
    (t_kitchen, 'Cabinet Carcass Installation', 'Fix base and wall carcasses per drawing. Check level and plumb on all units.', 6.0, 40, false),
    (t_kitchen, 'Countertop Template & Installation', 'Template countertop after cabinets are set. Install stone/laminate top, seal joints.', 4.0, 50, false),
    (t_kitchen, 'Door & Drawer Front Hanging', 'Hang all doors and drawers. Adjust hinges for level, consistent reveals.', 3.0, 55, false),
    (t_kitchen, 'Appliance Installation', 'Install hob, oven, extractor, dishwasher. Connect to services per manufacturer spec.', 3.0, 60, false),
    (t_kitchen, 'Plumbing Connections & Test', 'Connect sink, dishwasher and tap. Test all connections for leaks under pressure.', 2.0, 70, false),
    (t_kitchen, 'Snagging & Touch-Ups', 'Walk through with supervisor. Log all snag items. Resolve before handover.', 2.0, 80, false),
    (t_kitchen, 'Client Handover & Sign-Off', 'Present completed kitchen to client. Demonstrate appliances. Obtain voice sign-off.', 1.0, 90, false);

  -- ── 2. BEDROOM CUPBOARDS (BIC) ─────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('bedroom_cupboards', 'Built-In Cupboards — Full Install', true)
    RETURNING id INTO t_bedroom_bic;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_bedroom_bic, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_bedroom_bic, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_bedroom_bic, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_bedroom_bic, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_bedroom_bic, 'Wall Survey & Marking Out', 'Survey walls for plumb and level. Mark out positions of all units, rail heights, and door swings per drawing.', 1.0, 10, false),
    (t_bedroom_bic, 'Wall Preparation', 'Fill and sand any holes or protrusions in wall area. Ensure walls are clean and free of loose plaster.', 1.5, 15, false),
    (t_bedroom_bic, 'Carcass Delivery & Check', 'Receive factory packages. Scan QR codes. Verify all parts against packing list. Log any damage.', 1.0, 20, false),
    (t_bedroom_bic, 'Carcass Installation', 'Fix carcasses to walls per layout. Check level and plumb on all units. Secure fixings to studs.', 5.0, 30, false),
    (t_bedroom_bic, 'Shelving & Rail Installation', 'Install all fixed shelves, hanging rails and accessories per spec.', 2.0, 40, false),
    (t_bedroom_bic, 'Door Hanging & Adjustment', 'Hang all doors. Adjust hinges for consistent reveals and smooth operation.', 3.0, 50, false),
    (t_bedroom_bic, 'Handle & Hardware Fitting', 'Fit all handles, knobs and locking mechanisms per spec.', 1.0, 55, false),
    (t_bedroom_bic, 'Snagging & Touch-Ups', 'Walk through with supervisor. Log all snag items. Resolve and photograph.', 1.5, 80, false),
    (t_bedroom_bic, 'Client Handover & Sign-Off', 'Present completed cupboards to client. Demonstrate all functions. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 3. BATHROOM RENOVATION ─────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('bathroom_renovation', 'Bathroom Renovation — Full Fit', true)
    RETURNING id INTO t_bathroom;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_bathroom, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_bathroom, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_bathroom, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_bathroom, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_bathroom, 'Strip & Demo', 'Remove existing sanware, tiles, vanity and fittings. Photograph before strip begins. Protect floor drains.', 5.0, 10, false),
    (t_bathroom, 'Waterproofing (Walls & Floor)', 'Apply 2-coat waterproofing membrane to all wet areas per spec. Allow full cure time. Do not proceed until passed.', 4.0, 20, false),
    (t_bathroom, 'Floor Tile Laying', 'Lay floor tiles per pattern. Check level. Allow cure before grouting.', 4.0, 30, false),
    (t_bathroom, 'Wall Tile Laying', 'Lay wall tiles per pattern and height spec. Maintain consistent joints.', 6.0, 35, false),
    (t_bathroom, 'Grouting & Sealing', 'Grout all tiles. Seal grout joints in wet areas with silicone. Clean tiles.', 3.0, 40, false),
    (t_bathroom, 'Plumbing Rough-In & First Fix', 'Install supply and waste pipes to sanware positions per drawing. Pressure test.', 4.0, 45, false),
    (t_bathroom, 'Vanity Installation', 'Install vanity cabinet and countertop. Connect basin and tap.', 3.0, 50, false),
    (t_bathroom, 'Sanware Installation', 'Install toilet, bath/shower and all sanware. Connect to supply and waste. Test.', 4.0, 55, false),
    (t_bathroom, 'Accessories & Finishing', 'Install mirrors, towel rails, toilet roll holders, shower screens/doors.', 2.0, 60, false),
    (t_bathroom, 'Snagging & Touch-Ups', 'Walk through with supervisor. Log all snag items. Resolve and photograph.', 2.0, 80, false),
    (t_bathroom, 'Client Handover & Sign-Off', 'Present completed bathroom. Demonstrate all fittings. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 4. FULL HOME RENOVATION ────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('full_home_renovation', 'Full Home Renovation', true)
    RETURNING id INTO t_full_reno;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_full_reno, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_full_reno, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_full_reno, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_full_reno, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_full_reno, 'Scope Review & Drawing Issue', 'Issue all drawings to relevant teams. Mark up scope boundaries per room. Photograph as-built conditions.', 2.0, 5, false),
    (t_full_reno, 'Demolition & Strip', 'Complete demolition per scope. Protect non-demolition areas. Dispose rubble off-site.', 8.0, 10, false),
    (t_full_reno, 'Structural Modifications', 'Any beam, lintel or structural changes per engineer spec. Get sign off before covering.', 16.0, 15, false),
    (t_full_reno, 'Plumbing Rough-In', 'Install all supply and waste lines per layout. Pressure test.', 8.0, 20, false),
    (t_full_reno, 'Electrical Rough-In', 'Install DB, conduit, cabling per layout. Certificate required before cover-up.', 8.0, 25, false),
    (t_full_reno, 'Plastering & Skimming', 'Plaster and skim all walls and ceilings. Allow cure. Sand smooth before paint.', 16.0, 30, false),
    (t_full_reno, 'Waterproofing (Wet Areas)', 'Waterproof all bathroom and kitchen wet zones. Flood test before tiling.', 6.0, 35, false),
    (t_full_reno, 'Tiling', 'Lay all floor and wall tiles per drawings. Grout and seal.', 16.0, 40, false),
    (t_full_reno, 'Kitchen Installation', 'Install kitchen per kitchen sub-template. See kitchen tasks.', 20.0, 45, false),
    (t_full_reno, 'BIC & Built-In Joinery Install', 'Install all built-in cupboards and joinery per room drawings.', 16.0, 50, false),
    (t_full_reno, 'Painting — First Coat', 'Apply sealer and first coat of paint to all surfaces per colour schedule.', 12.0, 55, false),
    (t_full_reno, 'Painting — Finish Coat', 'Apply finish coat. Touch up all edges, skirtings and reveals.', 8.0, 60, false),
    (t_full_reno, 'Sanware & Plumbing Connections', 'Second fix all sanware and plumbing fittings. Test all connections.', 6.0, 65, false),
    (t_full_reno, 'Electrical Second Fix', 'Install all switches, sockets, light fittings, DB finishing.', 6.0, 70, false),
    (t_full_reno, 'Skirting, Architraves & Trims', 'Fit all skirting, door architraves, window boards and finishing trims.', 6.0, 75, false),
    (t_full_reno, 'Final Snagging Walk', 'Full property snag walk with supervisor. Log all items. Target resolution within 5 days.', 4.0, 85, false),
    (t_full_reno, 'Client Handover', 'Present completed home. Demo all systems. Issue warranty. Obtain signed voice handover.', 2.0, 90, false);

  -- ── 5. PAINTING ────────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('painting', 'Interior & Exterior Painting', true)
    RETURNING id INTO t_painting;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_painting, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_painting, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_painting, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_painting, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_painting, 'Surface Preparation', 'Fill all cracks, holes and imperfections. Sand surfaces smooth. Clean dust. Mask all fittings and trim.', 4.0, 10, false),
    (t_painting, 'Primer / Sealer Coat', 'Apply sealer coat to all bare areas. Allow full cure before next coat.', 4.0, 20, false),
    (t_painting, 'First Paint Coat', 'Apply first coat per colour schedule. Maintain wet edge. Photograph each room.', 6.0, 30, false),
    (t_painting, 'Second Paint Coat', 'Apply second coat after first coat cures. Check coverage and even finish.', 6.0, 40, false),
    (t_painting, 'Cut Lines & Trims', 'Cut in all edges, skirtings, architraves and ceilings by hand. Ensure clean lines.', 4.0, 50, false),
    (t_painting, 'Remove Masking & Clean Up', 'Remove all masking tape while paint is slightly tacky. Clean drips immediately.', 2.0, 60, false),
    (t_painting, 'Snagging & Touch-Ups', 'Walk through with supervisor. Touch up any holidays, drips or uneven areas.', 2.0, 80, false),
    (t_painting, 'Client Handover & Sign-Off', 'Walk through with client. Obtain voice sign-off on completed painting.', 0.5, 90, false);

  -- ── 6. WATERPROOFING ───────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('waterproofing', 'Waterproofing System', true)
    RETURNING id INTO t_waterproofing;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_waterproofing, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_waterproofing, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_waterproofing, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_waterproofing, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_waterproofing, 'Surface Preparation & Inspection', 'Inspect all surfaces for cracks, gaps and movement joints. Fill hairline cracks. Clean substrate.', 3.0, 10, false),
    (t_waterproofing, 'Crack Repair & Detailing', 'Treat all cracks with polyurethane or acrylic sealant. Install fibreglass tape on movement joints.', 3.0, 20, false),
    (t_waterproofing, 'Primer Coat Application', 'Apply primer to all areas per manufacturer spec. Allow tack time before membrane.', 2.0, 30, false),
    (t_waterproofing, 'First Membrane Coat', 'Apply first coat of waterproofing membrane at specified rate. Photograph wet film.', 3.0, 40, false),
    (t_waterproofing, 'Second Membrane Coat', 'Apply second coat perpendicular to first. Check coverage and thickness with gauge.', 3.0, 50, false),
    (t_waterproofing, 'Flood Test (24hr)', 'Pond water 50mm deep for 24 hours. Inspect for any seepage. Photograph test in progress and result.', 1.0, 60, false),
    (t_waterproofing, 'Protection Layer', 'Apply protection screed or board over membrane to protect during construction phase.', 2.0, 70, false),
    (t_waterproofing, 'Client Handover & Sign-Off', 'Present completed waterproofing. Issue 5-year waterproofing guarantee certificate. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 7. TILING ──────────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('tiling', 'Tiling — Floor & Wall', true)
    RETURNING id INTO t_tiling;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_tiling, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_tiling, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_tiling, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_tiling, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_tiling, 'Substrate Check & Preparation', 'Check substrate is dry, level and sound. Max deviation 3mm over 2m. Apply levelling compound as needed.', 2.0, 10, false),
    (t_tiling, 'Layout & Marking Out', 'Set out tile grid from centre of room. Mark reference lines. Confirm pattern direction with supervisor before cutting.', 1.0, 15, false),
    (t_tiling, 'Floor Tile Laying', 'Lay floor tiles on bed adhesive. Use spacers for consistent joints. Check level constantly.', 8.0, 20, false),
    (t_tiling, 'Wall Tile Laying', 'Lay wall tiles from bottom course up. Support cuts at top. Maintain level and plumb.', 8.0, 30, false),
    (t_tiling, 'Allow Cure (24hr)', 'Allow adhesive to cure fully before grouting. Do not walk on floor tiles for 24 hours.', 0.5, 40, false),
    (t_tiling, 'Grouting', 'Grout all joints. Work in manageable sections. Remove excess before setting.', 4.0, 50, false),
    (t_tiling, 'Silicone Sealing (Wet Zones)', 'Apply silicone bead to all internal corners and junctions in wet areas.', 1.5, 55, false),
    (t_tiling, 'Clean & Polish', 'Remove all grout haze with suitable cleaner. Polish tiles to a clean finish.', 2.0, 60, false),
    (t_tiling, 'Snagging & Touch-Ups', 'Walk through. Log all cracked, lippage or poorly-grouted tiles. Resolve before handover.', 1.5, 80, false),
    (t_tiling, 'Client Handover & Sign-Off', 'Walk through tiling with client. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 8. ROOFING ─────────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('roofing', 'Roofing — Repair & New Install', true)
    RETURNING id INTO t_roofing;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_roofing, 'Site Induction & PPE Briefing', 'CRITICAL: Full height-work induction required. Harnesses, hard hats, non-slip boots mandatory. Sign register.', 0.5, 1, true),
    (t_roofing, 'Toolbox Talk', 'Hold daily toolbox talk focusing on fall prevention and safe access. Record and photograph.', 0.5, 2, true),
    (t_roofing, 'End-of-Day Site Clean-Up', 'Clear all debris from roof and surrounding ground. Secure all loose materials against wind. Photograph.', 1.0, 98, true),
    (t_roofing, 'Daily Progress Report', 'Supervisor to submit daily report with photo documentation of completed roof sections.', 0.5, 99, true),
    (t_roofing, 'Fall Arrest Setup & Safety Inspection', 'Install anchor points, safety lines and edge protection per safety plan. Photograph all safety setups.', 2.0, 5, false),
    (t_roofing, 'Roof Inspection & Assessment', 'Full inspection of existing roof structure. Photograph all defects. Log scope of repair vs replacement.', 2.0, 10, false),
    (t_roofing, 'Strip Existing Roof Covering', 'Remove existing tiles/sheeting/membrane as per scope. Inspect purlins and structure. Log any rot or damage.', 8.0, 15, false),
    (t_roofing, 'Structural Repairs (if required)', 'Repair or replace damaged purlins, rafters or battens. Get structural sign-off before re-covering.', 8.0, 20, false),
    (t_roofing, 'Roof Covering Installation', 'Install new roof sheeting/tiles/membrane per spec and pattern. Start from eave, work upward. Lap per spec.', 16.0, 30, false),
    (t_roofing, 'Flashings & Penetrations', 'Install all ridge caps, valley flashings, pipe penetrations and parapet capping. Seal all penetrations.', 6.0, 40, false),
    (t_roofing, 'Gutters & Downpipes', 'Install gutters at correct fall to downpipes. Fix downpipes to wall. Test with water flow.', 4.0, 50, false),
    (t_roofing, 'Leak Test (Rain Test)', 'Perform hose test on completed roof. Inspect interior for any leaks. Photograph result.', 2.0, 60, false),
    (t_roofing, 'Snagging & Touch-Ups', 'Final inspection. Log all items. Resolve before handover.', 2.0, 80, false),
    (t_roofing, 'Client Handover & Sign-Off', 'Walk through completed roofing work with client. Issue guarantee. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 9. SHOPFITTING ─────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('shopfitting', 'Shopfitting — Commercial Fit-Out', true)
    RETURNING id INTO t_shopfitting;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_shopfitting, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_shopfitting, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_shopfitting, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_shopfitting, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_shopfitting, 'Strip & Demolition', 'Remove existing shopfit as per scope. Protect existing services. Label retained items.', 6.0, 10, false),
    (t_shopfitting, 'Partitioning & Bulkheads', 'Erect steel stud partitions and bulkheads per plan. Ensure plumb and square.', 12.0, 20, false),
    (t_shopfitting, 'Ceiling Grid & Tiles', 'Install suspended ceiling grid at correct height. Lay ceiling tiles. Leave access for services.', 8.0, 25, false),
    (t_shopfitting, 'Electrical First Fix', 'Install DB, conduit and cabling for lighting, sockets and signage circuits.', 8.0, 30, false),
    (t_shopfitting, 'Shopfit Joinery Installation', 'Install all counter units, display shelving, back-wall units and feature joinery per drawing.', 16.0, 40, false),
    (t_shopfitting, 'Countertop & Glass Installation', 'Install countertops and glass display cases. Silicon and bead all joints.', 6.0, 45, false),
    (t_shopfitting, 'Flooring Installation', 'Lay floor covering (vinyl, tile or screed) per spec. Protect during balance of works.', 8.0, 50, false),
    (t_shopfitting, 'Electrical Second Fix', 'Install all light fittings, power sockets, switches. Test circuits.', 4.0, 55, false),
    (t_shopfitting, 'Signage & Branding', 'Install all signage, vinyl wraps and branding elements per client supplied artwork.', 4.0, 60, false),
    (t_shopfitting, 'Painting & Touch-Ups', 'Paint all new surfaces per colour schedule. Touch up existing walls where needed.', 4.0, 65, false),
    (t_shopfitting, 'Snagging Walk', 'Full snag walk with supervisor and client. Log items, target 48hr resolution.', 3.0, 80, false),
    (t_shopfitting, 'Client Handover & Sign-Off', 'Hand over completed shopfit. Demonstrate all systems. Obtain voice sign-off.', 1.0, 90, false);

  -- ── 10. PLUMBING ───────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('plumbing', 'Plumbing — Residential & Commercial', true)
    RETURNING id INTO t_plumbing;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_plumbing, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_plumbing, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_plumbing, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_plumbing, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_plumbing, 'Isolate Water Supply & Inspect', 'Locate and isolate main supply. Photograph meter reading before and after work. Inspect existing pipework.', 1.0, 10, false),
    (t_plumbing, 'Supply Line Installation', 'Install new copper/CPVC/PEX supply lines per layout. Clip to spec. Test for pressure loss.', 6.0, 20, false),
    (t_plumbing, 'Waste & Drain Installation', 'Install uPVC waste lines at correct fall. Connect to municipal drain per SANS 10400.', 6.0, 25, false),
    (t_plumbing, 'Geyser / Hot Water System', 'Install geyser/heat pump and connections per manufacturer spec. Fit drip tray and overflow.', 4.0, 30, false),
    (t_plumbing, 'Sanware Connection & Test', 'Connect all sanware (basins, baths, showers, WCs). Test for leaks. Flush and clear drain lines.', 4.0, 40, false),
    (t_plumbing, 'Final Pressure Test', 'Pressure test entire system. Hold 600kPa for 30 min. Log result with photo.', 1.0, 50, false),
    (t_plumbing, 'Snagging & Touch-Ups', 'Log any dripping joints, slow drains or faulty fittings. Resolve before handover.', 1.0, 80, false),
    (t_plumbing, 'Client Handover & Sign-Off', 'Demonstrate all plumbing installations. Hand over compliance certificate. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 11. ELECTRICAL ─────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('electrical', 'Electrical — Residential & Commercial', true)
    RETURNING id INTO t_electrical;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_electrical, 'Site Induction & PPE Briefing', 'CRITICAL: Full electrical safety induction. Insulated tools, rubber gloves, arc flash PPE mandatory. Sign register.', 0.5, 1, true),
    (t_electrical, 'Toolbox Talk', 'Hold daily toolbox talk focusing on live work safety, LOTO procedures and arc flash. Record and photograph.', 0.5, 2, true),
    (t_electrical, 'End-of-Day Site Clean-Up', 'Clear all off-cuts and cable waste. Secure all live work with appropriate coverings. Photograph.', 1.0, 98, true),
    (t_electrical, 'Daily Progress Report', 'Supervisor to submit daily report. Include photos of completed circuit boards, conduit runs, and installed fittings.', 0.5, 99, true),
    (t_electrical, 'Isolate & Test Supply', 'Lock out/tag out existing supply. Test all circuits dead before work begins. Photograph LOTO devices.', 1.0, 5, false),
    (t_electrical, 'DB Board Installation', 'Install new DB board per layout. Mount at correct height. Label all ways before energising.', 4.0, 10, false),
    (t_electrical, 'Conduit & Cable Routes', 'Install conduit runs and cable trays per drawing. Ensure correct support spacing.', 8.0, 20, false),
    (t_electrical, 'Cabling — Power Circuits', 'Pull all power circuit cables. Tag both ends. Leave sufficient tail length at outlets and DB.', 6.0, 25, false),
    (t_electrical, 'Cabling — Lighting Circuits', 'Pull all lighting cables. Group per circuit. Tag and record on cable schedule.', 4.0, 30, false),
    (t_electrical, 'First Fix Inspection', 'Nominated electrician to inspect all rough-in work before covering. Sign off mandatory.', 1.0, 35, false),
    (t_electrical, 'Second Fix — Sockets & Switches', 'Install all socket outlets, switches and faceplates. Terminate at DB.', 6.0, 40, false),
    (t_electrical, 'Light Fittings Installation', 'Install all light fittings, downlights and emergency lights. Test each circuit.', 4.0, 45, false),
    (t_electrical, 'Full Circuit Test & Commissioning', 'Test all circuits with multi-meter and earth leakage tester. Record results on test schedule.', 3.0, 50, false),
    (t_electrical, 'CoC Inspection', 'Licensed electrician to inspect and issue Certificate of Compliance (CoC).', 1.0, 60, false),
    (t_electrical, 'Snagging & Touch-Ups', 'Log all non-operational circuits, faulty fittings or labelling issues. Resolve.', 1.5, 80, false),
    (t_electrical, 'Client Handover & Sign-Off', 'Hand over CoC to client. Demonstrate all circuits and emergency systems. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 12. ROPE ACCESS ────────────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('rope_access', 'Rope Access Works', true)
    RETURNING id INTO t_rope_access;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_rope_access, 'Site Induction & PPE Briefing', 'CRITICAL: Full rope access induction. IRATA Level 2+ supervisor on site at all times. All gear inspected and logged.', 0.5, 1, true),
    (t_rope_access, 'Toolbox Talk', 'Toolbox talk MUST cover rescue plan, anchor point inspection, weather limits. Document and photograph.', 0.5, 2, true),
    (t_rope_access, 'End-of-Day Site Clean-Up', 'Retrieve all ropes and equipment from height. Inspect for damage. Log any gear requiring retirement.', 1.0, 98, true),
    (t_rope_access, 'Daily Progress Report', 'Supervisor to submit progress report with photos taken from height of completed work.', 0.5, 99, true),
    (t_rope_access, 'Anchor Point Design & Certification', 'Structural engineer to certify anchor points before rigging. Photograph and record load ratings.', 2.0, 5, false),
    (t_rope_access, 'Rigging & Pre-Use Inspection', 'Rig ropes per work plan. IRATA supervisor to inspect all rigging before anyone descends.', 2.0, 10, false),
    (t_rope_access, 'Rope Access Work Execution', 'Execute scope work (painting, sealing, inspection) per method statement. Buddy system at all times.', 16.0, 20, false),
    (t_rope_access, 'Photography & Condition Reporting', 'Photograph all completed work areas and any defects found. Generate condition report.', 2.0, 30, false),
    (t_rope_access, 'De-Rig & Equipment Inspection', 'De-rig all ropes and equipment. Full post-use inspection. Log any gear requiring retirement.', 1.0, 40, false),
    (t_rope_access, 'Client Handover & Sign-Off', 'Present condition report and photo evidence to client. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 13. STEEL FABRICATION ──────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('steel_fabrication', 'Steel Fabrication & Installation', true)
    RETURNING id INTO t_steel_fab;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_steel_fab, 'Site Induction & PPE Briefing', 'Welding PPE required: helmet, leather gloves, welding jacket, boots. Full hot works induction. Sign register.', 0.5, 1, true),
    (t_steel_fab, 'Toolbox Talk', 'Toolbox talk MUST cover hot works, fire watch, compressed gas safety. Record and photograph.', 0.5, 2, true),
    (t_steel_fab, 'End-of-Day Site Clean-Up', 'Clear all steel off-cuts and grinding sparks. Ensure fire watch is completed after welding stops. Photograph.', 1.0, 98, true),
    (t_steel_fab, 'Daily Progress Report', 'Supervisor to submit daily progress report with photos of completed fabrication.', 0.5, 99, true),
    (t_steel_fab, 'Drawing Review & Material Check', 'Review fabrication drawings with welder. Verify steel sections, sizes and grades match spec.', 1.0, 10, false),
    (t_steel_fab, 'Steel Cutting & Preparation', 'Cut all sections to length per cut list. Deburr and grind cut ends. Label with section mark.', 8.0, 20, false),
    (t_steel_fab, 'Assembly & Tacking', 'Assemble components per drawing. Tack weld in position. Check square and level before final weld.', 8.0, 30, false),
    (t_steel_fab, 'Full Welding', 'Complete all full penetration welds per spec. Grind welds smooth where required.', 12.0, 40, false),
    (t_steel_fab, 'Quality Inspection (Welds)', 'Visual inspection of all welds per AWS D1.1. Photograph all critical joints.', 1.0, 45, false),
    (t_steel_fab, 'Galvanising / Priming / Painting', 'Apply specified coating system — galvanise (off-site) or prime and paint on site.', 4.0, 50, false),
    (t_steel_fab, 'On-Site Installation', 'Transport and install fabricated structure on site. Bolt-up or weld to existing structure per drawing.', 8.0, 60, false),
    (t_steel_fab, 'Snagging & Touch-Ups', 'Log any misalignments, weld defects or coating damage. Resolve before handover.', 2.0, 80, false),
    (t_steel_fab, 'Client Handover & Sign-Off', 'Inspect installed structure with client. Issue fabrication compliance documentation. Obtain voice sign-off.', 0.5, 90, false);

  -- ── 14. SOLAR INSTALLATION ─────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('solar_installation', 'Solar PV System Installation', true)
    RETURNING id INTO t_solar;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_solar, 'Site Induction & PPE Briefing', 'Electrical and height work safety induction. Arc flash and harness PPE mandatory. Sign register.', 0.5, 1, true),
    (t_solar, 'Toolbox Talk', 'Toolbox talk to cover PV electrical safety, DC vs AC risks, and roof access safety. Record and photograph.', 0.5, 2, true),
    (t_solar, 'End-of-Day Site Clean-Up', 'Secure all panels against wind. Cap all unused DC cables. Photograph roof and DB area.', 1.0, 98, true),
    (t_solar, 'Daily Progress Report', 'Supervisor to submit progress report with photos of panel installation, inverter and wiring.', 0.5, 99, true),
    (t_solar, 'Roof Structure Inspection', 'Inspect roof structure for suitability. Confirm load capacity with engineer for panel weight.', 2.0, 10, false),
    (t_solar, 'Mounting Rail Installation', 'Install roof mounting rails at correct spacing per panel layout. Check level and weatherproofing at penetrations.', 6.0, 20, false),
    (t_solar, 'Panel Installation & Clamping', 'Mount solar panels on rails. Clamp to spec torque. Maintain 2 person lift procedure.', 6.0, 25, false),
    (t_solar, 'DC Wiring & String Configuration', 'Wire panel strings per inverter spec. Insulate and label all cables. Test VOC before connecting inverter.', 4.0, 30, false),
    (t_solar, 'Inverter Installation', 'Mount inverter in correct location. Make AC and DC connections per spec. Do not energise until signed off.', 3.0, 40, false),
    (t_solar, 'Battery Storage Installation (if applicable)', 'Install battery bank and BMS per spec. Connect to inverter. Set charge parameters.', 4.0, 45, false),
    (t_solar, 'DB Modifications & Grid Connection', 'Modify existing DB for solar feed-in. Install isolation switches and energy meter. Get electrician sign-off.', 4.0, 50, false),
    (t_solar, 'Commissioning & Test', 'Energise system. Monitor inverter output. Test all safety switches. Record generation data.', 2.0, 60, false),
    (t_solar, 'CoC & Compliance Certificate', 'Licensed electrician to inspect and issue electrical CoC. Submit application for municipal grid tie (if required).', 1.0, 65, false),
    (t_solar, 'Client Handover & Sign-Off', 'Demonstrate monitoring app and system performance to client. Hand over CoC. Obtain voice sign-off.', 1.0, 90, false);

  -- ── 15. CCTV & ACCESS CONTROL ──────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('cctv_access_control', 'CCTV & Access Control Installation', true)
    RETURNING id INTO t_cctv;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_cctv, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_cctv, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_cctv, 'End-of-Day Site Clean-Up', 'Clear all cable off-cuts and packaging. Secure all partially installed equipment. Photograph.', 1.0, 98, true),
    (t_cctv, 'Daily Progress Report', 'Supervisor to submit daily progress report with photos of camera positions and control room progress.', 0.5, 99, true),
    (t_cctv, 'Site Survey & Camera Position Marking', 'Walk site with client. Mark all camera, reader and control room positions per design. Photograph marked positions.', 2.0, 10, false),
    (t_cctv, 'Cable Routing & Conduit', 'Install conduit and cable trays for all camera and access control cable runs.', 6.0, 20, false),
    (t_cctv, 'CCTV Camera Installation', 'Mount and aim all cameras per survey. Install and terminate cables at head end.', 6.0, 30, false),
    (t_cctv, 'Access Control Hardware', 'Install readers, electric locks, REX buttons and door controllers per access control plan.', 6.0, 35, false),
    (t_cctv, 'DVR / NVR & Control Room Setup', 'Install and configure recorder. Connect cameras. Set recording schedule and retention period.', 4.0, 40, false),
    (t_cctv, 'Network Configuration', 'Configure IP cameras and access controllers on client network. Set static IPs. Test remote access.', 3.0, 45, false),
    (t_cctv, 'System Testing & Camera Aiming', 'Test all cameras for clear image, night vision and motion detection. Fine-tune camera angles.', 3.0, 50, false),
    (t_cctv, 'User Training', 'Train client staff on camera playback, access level management and alarm response.', 1.5, 60, false),
    (t_cctv, 'Snagging & Touch-Ups', 'Log any blind spots, faulty readers or access issues. Resolve before handover.', 1.5, 80, false),
    (t_cctv, 'Client Handover & Sign-Off', 'Walk through completed system with client. Hand over user manual and login credentials. Obtain voice sign-off.', 1.0, 90, false);

  -- ────────────────────────────────────────────────────────────
  -- FACTORY TEMPLATES (4 templates)
  -- These are for factory-side production jobs, not site projects
  -- ────────────────────────────────────────────────────────────

  -- ── FACTORY 1. KITCHEN UNITS ────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('kitchen_renovation', 'Factory: Kitchen Unit Production', true)
    RETURNING id INTO t_factory_kitchen;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_factory_kitchen, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_factory_kitchen, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_factory_kitchen, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_factory_kitchen, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_factory_kitchen, 'Set Out & Drawing Review', 'Review all kitchen drawings. Mark out panel sizes on sheets. Confirm edge banding and finish spec.', 1.0, 5, false),
    (t_factory_kitchen, 'Panel Cutting — Carcass', 'Cut all carcass panels (sides, tops, bottoms, shelves) to cut list. Label each panel with unit/position code.', 6.0, 10, false),
    (t_factory_kitchen, 'Edge Banding Application', 'Apply edge banding to all visible edges. Trim and sand flush. Inspect for lifting or gaps.', 4.0, 15, false),
    (t_factory_kitchen, 'Boring & Dowelling', 'Bore all cabinet joints, shelf pin holes, and hinge positions per CNC program or jig.', 3.0, 20, false),
    (t_factory_kitchen, 'Carcass Assembly', 'Assemble carcasses with dowels and screws. Check square before glue sets.', 6.0, 25, false),
    (t_factory_kitchen, 'Door & Drawer Front Cutting', 'Cut all door and drawer fronts per cut list. Apply edge banding. Check sizes match carcass openings.', 4.0, 30, false),
    (t_factory_kitchen, 'Set Out Photo Submission', 'Photograph completed set out (first 3 units assembled). Submit for supervisor approval before continuing.', 0.5, 32, false),
    (t_factory_kitchen, 'Hardware Pre-Fitting', 'Fit all concealed hinges to doors in factory. Pre-load drawer runners into carcasses.', 3.0, 35, false),
    (t_factory_kitchen, 'Quality Check & Snag', 'Full QC inspection. Check all dimensions, square, edge banding and finish. Log and fix any defects.', 2.0, 40, false),
    (t_factory_kitchen, 'Packing & QR Labelling', 'Pack all units and doors in protective wrap. Print and stick QR label on each package. Complete packing list.', 2.0, 45, false);

  -- ── FACTORY 2. BUILT-IN CUPBOARDS ──────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('bedroom_cupboards', 'Factory: BIC Unit Production', true)
    RETURNING id INTO t_factory_bic;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_factory_bic, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_factory_bic, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_factory_bic, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_factory_bic, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_factory_bic, 'Drawing Review & Cut List Check', 'Review BIC drawings and cut list. Confirm board specification, quantities and edge banding type.', 1.0, 5, false),
    (t_factory_bic, 'Panel Cutting — Carcass', 'Cut all carcass panels to cut list. Label each panel with unit/position code.', 6.0, 10, false),
    (t_factory_bic, 'Edge Banding', 'Apply edge banding to all visible edges. Trim and sand flush.', 3.0, 15, false),
    (t_factory_bic, 'Boring & Dowelling', 'Bore all joint holes, shelf pin holes and hinge positions per jig or CNC program.', 3.0, 20, false),
    (t_factory_bic, 'Carcass Assembly', 'Assemble all carcasses. Check square. Apply back panel.', 5.0, 25, false),
    (t_factory_bic, 'Set Out Photo Submission', 'Photograph first 2 assembled units. Submit for supervisor approval before continuing.', 0.5, 28, false),
    (t_factory_bic, 'Door Cutting & Banding', 'Cut all doors per cut list. Band, trim and sand all edges.', 4.0, 30, false),
    (t_factory_bic, 'Hinge Pre-Fitting on Doors', 'Fit concealed hinges to doors in factory for faster site installation.', 2.0, 35, false),
    (t_factory_bic, 'Quality Check & Snag', 'Full QC inspection. Check all dimensions, square, edge banding and finish. Log and fix defects.', 1.5, 40, false),
    (t_factory_bic, 'Packing & QR Labelling', 'Pack all units and doors. Print and stick QR label on each package. Complete packing list.', 1.5, 45, false);

  -- ── FACTORY 3. VANITY UNITS ─────────────────────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('bathroom_renovation', 'Factory: Vanity Unit Production', true)
    RETURNING id INTO t_factory_vanity;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_factory_vanity, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_factory_vanity, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_factory_vanity, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_factory_vanity, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_factory_vanity, 'Drawing Review & Material Check', 'Review vanity drawings. Confirm board specification and waterproof-rated board in wet areas.', 0.5, 5, false),
    (t_factory_vanity, 'Panel Cutting', 'Cut all panels to cut list. Label all pieces.', 3.0, 10, false),
    (t_factory_vanity, 'Waterproof Edge Sealing', 'Seal all exposed edges with waterproof PVC edge banding. Critical for bathroom environment.', 2.0, 15, false),
    (t_factory_vanity, 'Carcass Assembly', 'Assemble vanity carcasses. Check square. Apply back.', 3.0, 20, false),
    (t_factory_vanity, 'Set Out Photo Submission', 'Photograph assembled carcass. Submit for supervisor approval before proceeding.', 0.5, 22, false),
    (t_factory_vanity, 'Door Cutting & Banding', 'Cut doors per cut list. Apply waterproof edge banding. Sand smooth.', 2.0, 25, false),
    (t_factory_vanity, 'Hinge Pre-Fitting', 'Fit hinges to doors in factory.', 1.0, 30, false),
    (t_factory_vanity, 'Quality Check & Snag', 'Full QC check. Check dimensions, edge sealing and finish. Fix any defects.', 1.0, 40, false),
    (t_factory_vanity, 'Packing & QR Labelling', 'Pack vanity units. Apply QR label. Complete packing list.', 1.0, 45, false);

  -- ── FACTORY 4. SHOPFIT COUNTERS & DISPLAY ──────────────────
  INSERT INTO service_templates (service_type, name, is_system_default)
    VALUES ('shopfitting', 'Factory: Shopfit Counter & Display Production', true)
    RETURNING id INTO t_factory_shop;

  INSERT INTO template_tasks (template_id, name, instructions, estimated_hours, sort_order, is_universal) VALUES
    (t_factory_shop, 'Site Induction & PPE Briefing', 'Conduct mandatory site induction for all new team members. Verify PPE is worn correctly. Sign register.', 0.5, 1, true),
    (t_factory_shop, 'Toolbox Talk', 'Hold daily toolbox talk. Record topic, attendees and sign off. Photograph the register.', 0.5, 2, true),
    (t_factory_shop, 'End-of-Day Site Clean-Up', 'Clear all off-cuts, debris and dust. Stack materials neatly. Secure tools. Take photo of completed clean site.', 1.0, 98, true),
    (t_factory_shop, 'Daily Progress Report', 'Supervisor to submit daily progress report including photos of completed work sections before leaving site.', 0.5, 99, true),
    (t_factory_shop, 'Drawing Review & Material Confirmation', 'Review all shopfit drawings with production manager. Confirm board grades, laminates and special materials.', 1.5, 5, false),
    (t_factory_shop, 'Panel Cutting — All Units', 'Cut all counter sides, shelves, bases, backs and feature panels per cut list.', 8.0, 10, false),
    (t_factory_shop, 'Edge Banding & Finishing', 'Apply specified edge banding to all visible edges. Match to laminate colour per spec.', 4.0, 15, false),
    (t_factory_shop, 'Counter Unit Assembly', 'Assemble counter base units. Check square. Add back panels where specified.', 6.0, 20, false),
    (t_factory_shop, 'Display Shelving Assembly', 'Assemble all display shelving units. Install lighting channel where required.', 4.0, 25, false),
    (t_factory_shop, 'Set Out Photo Submission', 'Photograph completed counter and display unit set. Submit for supervisor approval.', 0.5, 28, false),
    (t_factory_shop, 'Glass & Acrylic Fittings', 'Fit all glass shelves, acrylic panels and display case components. Handle with care.', 3.0, 30, false),
    (t_factory_shop, 'Signage & Branding Integration', 'Fit all routed logo panels, LED channel letters or vinyl backing panels per branding spec.', 3.0, 35, false),
    (t_factory_shop, 'Quality Check & Snag', 'Full QC inspection of all units. Check finish, square, labels. Fix all defects.', 2.0, 40, false),
    (t_factory_shop, 'Packing & QR Labelling', 'Pack all units in protective wrap. Apply QR code labels. Complete packing list for driver.', 2.0, 45, false);

END $$;
