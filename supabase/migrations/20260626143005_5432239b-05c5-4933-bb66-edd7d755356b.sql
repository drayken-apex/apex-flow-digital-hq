
-- Enums
CREATE TYPE public.discovery_status AS ENUM ('requested','scheduled','in_progress','completed','cancelled','follow_up_needed');
CREATE TYPE public.roadmap_status AS ENUM ('draft','presented','approved','active','completed','archived');
CREATE TYPE public.roadmap_item_status AS ENUM ('recommended','approved','declined','deferred','converted');
CREATE TYPE public.recommendation_status AS ENUM ('draft','presented','approved','declined','deferred','converted');
CREATE TYPE public.budget_range AS ENUM ('under_5k','5k_15k','15k_50k','50k_150k','150k_plus','undisclosed');
CREATE TYPE public.timeline_preference AS ENUM ('immediate','one_to_three_months','three_to_six_months','six_to_twelve_months','exploratory');
CREATE TYPE public.relationship_preference AS ENUM ('project_based','ongoing_partnership','retainer','undecided');

-- Extend timeline event types
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'discovery_created';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'discovery_status_changed';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'roadmap_created';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'roadmap_approved';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'roadmap_item_added';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'roadmap_item_converted';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'recommendation_created';
ALTER TYPE public.timeline_event_type ADD VALUE IF NOT EXISTS 'recommendation_converted';
