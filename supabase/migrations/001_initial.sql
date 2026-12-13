-- Football Manager Database Schema

-- Countries
create table if not exists countries (
  id serial primary key,
  name text not null,
  code char(3) not null,
  flag_emoji text not null
);

-- Competitions
create table if not exists competitions (
  id serial primary key,
  name text not null,
  short_name text not null,
  type text not null,
  country_id int references countries(id),
  tier int not null default 1,
  teams_count int not null default 20,
  logo_emoji text not null default '🏆',
  primary_color text not null default '#1a1a1a'
);

-- Clubs
create table if not exists clubs (
  id serial primary key,
  name text not null,
  short_name text not null,
  country_id int not null references countries(id),
  competition_id int not null references competitions(id),
  reputation int not null default 70,
  budget bigint not null default 50000000,
  wage_budget bigint not null default 5000000,
  wage_budget_used bigint not null default 0,
  stadium_name text not null default 'Estádio',
  stadium_capacity int not null default 30000,
  founded_year int not null default 1900,
  primary_color text not null default '#1a1a1a',
  secondary_color text not null default '#ffffff',
  logo_emoji text not null default '⚽'
);

-- Players
create table if not exists players (
  id serial primary key,
  name text not null,
  nationality_id int not null references countries(id),
  club_id int references clubs(id),
  position text not null,
  age int not null,
  overall int not null,
  potential int not null,
  pace int not null default 70,
  shooting int not null default 70,
  passing int not null default 70,
  dribbling int not null default 70,
  defending int not null default 70,
  physical int not null default 70,
  gk_diving int,
  gk_handling int,
  gk_kicking int,
  gk_reflexes int,
  gk_speed int,
  gk_positioning int,
  value bigint not null default 1000000,
  weekly_wage int not null default 10000,
  contract_expires date not null default (now() + interval '3 years'),
  jersey_number int not null default 1,
  form int not null default 7,
  fitness int not null default 100,
  injured boolean not null default false,
  injury_duration_days int not null default 0
);

-- Managers
create table if not exists managers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  nationality_id int not null references countries(id),
  age int not null default 40,
  reputation int not null default 60,
  current_club_id int not null references clubs(id),
  career_start_date date not null default now(),
  preferred_formation text not null default '4-3-3',
  created_at timestamptz not null default now()
);

-- Seasons
create table if not exists seasons (
  id serial primary key,
  name text not null,
  start_date date not null,
  end_date date not null,
  current_game_date date not null,
  is_active boolean not null default false
);

-- Competition Seasons (links competitions to seasons)
create table if not exists competition_seasons (
  id serial primary key,
  competition_id int not null references competitions(id),
  season_id int not null references seasons(id),
  status text not null default 'active',
  unique(competition_id, season_id)
);

-- Standings
create table if not exists standings (
  id serial primary key,
  competition_season_id int not null references competition_seasons(id),
  club_id int not null references clubs(id),
  played int not null default 0,
  won int not null default 0,
  drawn int not null default 0,
  lost int not null default 0,
  goals_for int not null default 0,
  goals_against int not null default 0,
  points int not null default 0,
  unique(competition_season_id, club_id)
);

-- Matches
create table if not exists matches (
  id serial primary key,
  competition_season_id int not null references competition_seasons(id),
  home_club_id int not null references clubs(id),
  away_club_id int not null references clubs(id),
  match_date date not null,
  round_number int not null default 1,
  round_name text not null default 'Round 1',
  status text not null default 'scheduled',
  home_score int not null default 0,
  away_score int not null default 0,
  attendance int not null default 0,
  home_formation text not null default '4-3-3',
  away_formation text not null default '4-3-3',
  match_data jsonb
);

-- Tactics
create table if not exists tactics (
  id serial primary key,
  manager_id uuid not null references managers(id) on delete cascade,
  name text not null,
  formation text not null default '4-3-3',
  mentality text not null default 'balanced',
  press_intensity text not null default 'medium',
  defensive_line text not null default 'normal',
  width text not null default 'normal',
  tempo text not null default 'normal',
  play_through text not null default 'mixed',
  cross_preference text not null default 'mixed',
  fullback_behavior text not null default 'automatic',
  set_piece_routine jsonb,
  player_positions jsonb not null default '[]',
  is_active boolean not null default false
);

-- Transfers
create table if not exists transfers (
  id serial primary key,
  player_id int not null references players(id),
  from_club_id int references clubs(id),
  to_club_id int not null references clubs(id),
  status text not null default 'proposed',
  transfer_fee bigint not null default 0,
  weekly_wage int not null default 0,
  created_at timestamptz not null default now()
);

-- Sponsorships
create table if not exists sponsorships (
  id serial primary key,
  club_id int not null references clubs(id),
  sponsor_name text not null,
  sponsor_logo_emoji text not null default '💼',
  type text not null,
  annual_value bigint not null,
  start_date date not null,
  end_date date not null,
  status text not null default 'active'
);

-- News
create table if not exists news (
  id serial primary key,
  headline text not null,
  content text not null,
  type text not null default 'general',
  importance int not null default 5,
  club_id int references clubs(id),
  match_id int references matches(id),
  published_at timestamptz not null default now()
);

-- Manager Job Offers
create table if not exists manager_job_offers (
  id serial primary key,
  manager_id uuid not null references managers(id) on delete cascade,
  club_id int not null references clubs(id),
  contract_length int not null default 2,
  annual_salary bigint not null default 500000,
  message text not null default '',
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

-- RLS Policies
alter table managers enable row level security;
alter table tactics enable row level security;
alter table manager_job_offers enable row level security;
alter table countries enable row level security;
alter table competitions enable row level security;
alter table clubs enable row level security;
alter table players enable row level security;
alter table seasons enable row level security;
alter table competition_seasons enable row level security;
alter table standings enable row level security;
alter table matches enable row level security;
alter table news enable row level security;
alter table transfers enable row level security;
alter table sponsorships enable row level security;

create policy "managers_own" on managers for all using (auth.uid() = user_id);
create policy "tactics_own" on tactics for all using (
  manager_id in (select id from managers where user_id = auth.uid())
);
create policy "job_offers_own" on manager_job_offers for all using (
  manager_id in (select id from managers where user_id = auth.uid())
);

-- Public read + write for game data (server routes handle auth)
create policy "public_read_countries" on countries for select using (true);
create policy "public_write_countries" on countries for insert with check (true);
create policy "public_read_competitions" on competitions for select using (true);
create policy "public_write_competitions" on competitions for insert with check (true);
create policy "public_read_clubs" on clubs for select using (true);
create policy "public_write_clubs" on clubs for insert with check (true);
create policy "public_update_clubs" on clubs for update using (true);
create policy "public_read_players" on players for select using (true);
create policy "public_write_players" on players for insert with check (true);
create policy "public_update_players" on players for update using (true);
create policy "public_read_seasons" on seasons for select using (true);
create policy "public_write_seasons" on seasons for insert with check (true);
create policy "public_read_competition_seasons" on competition_seasons for select using (true);
create policy "public_write_competition_seasons" on competition_seasons for insert with check (true);
create policy "public_read_standings" on standings for select using (true);
create policy "public_write_standings" on standings for insert with check (true);
create policy "public_update_standings" on standings for update using (true);
create policy "public_read_matches" on matches for select using (true);
create policy "public_write_matches" on matches for insert with check (true);
create policy "public_update_matches" on matches for update using (true);
create policy "public_read_news" on news for select using (true);
create policy "public_write_news" on news for insert with check (true);
create policy "public_read_transfers" on transfers for select using (true);
create policy "public_write_transfers" on transfers for insert with check (true);
create policy "public_read_sponsorships" on sponsorships for select using (true);
create policy "public_write_sponsorships" on sponsorships for insert with check (true);

-- Indexes for performance
create index if not exists idx_players_club on players(club_id);
create index if not exists idx_matches_home on matches(home_club_id);
create index if not exists idx_matches_away on matches(away_club_id);
create index if not exists idx_matches_date on matches(match_date);
create index if not exists idx_matches_competition on matches(competition_season_id);
create index if not exists idx_standings_competition on standings(competition_season_id);
create index if not exists idx_news_published on news(published_at desc);
create index if not exists idx_transfers_player on transfers(player_id);
create index if not exists idx_transfers_to_club on transfers(to_club_id);
