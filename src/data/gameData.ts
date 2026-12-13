// Static game data: countries, competitions, clubs
// Players are generated procedurally by generator.ts

export const COUNTRIES_DATA = [
  { id: 1, name: 'England', code: 'ENG', flag_emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { id: 2, name: 'Spain', code: 'ESP', flag_emoji: '🇪🇸' },
  { id: 3, name: 'Germany', code: 'GER', flag_emoji: '🇩🇪' },
  { id: 4, name: 'Italy', code: 'ITA', flag_emoji: '🇮🇹' },
  { id: 5, name: 'France', code: 'FRA', flag_emoji: '🇫🇷' },
  { id: 6, name: 'Brazil', code: 'BRA', flag_emoji: '🇧🇷' },
  { id: 7, name: 'Argentina', code: 'ARG', flag_emoji: '🇦🇷' },
  { id: 8, name: 'Portugal', code: 'POR', flag_emoji: '🇵🇹' },
  { id: 9, name: 'Netherlands', code: 'NED', flag_emoji: '🇳🇱' },
  { id: 10, name: 'Belgium', code: 'BEL', flag_emoji: '🇧🇪' },
  { id: 11, name: 'Uruguay', code: 'URU', flag_emoji: '🇺🇾' },
  { id: 12, name: 'Colombia', code: 'COL', flag_emoji: '🇨🇴' },
  { id: 13, name: 'Mexico', code: 'MEX', flag_emoji: '🇲🇽' },
  { id: 14, name: 'Nigeria', code: 'NGA', flag_emoji: '🇳🇬' },
  { id: 15, name: 'Senegal', code: 'SEN', flag_emoji: '🇸🇳' },
  { id: 16, name: 'Ivory Coast', code: 'CIV', flag_emoji: '🇨🇮' },
  { id: 17, name: 'Cameroon', code: 'CMR', flag_emoji: '🇨🇲' },
  { id: 18, name: 'Morocco', code: 'MAR', flag_emoji: '🇲🇦' },
  { id: 19, name: 'Croatia', code: 'CRO', flag_emoji: '🇭🇷' },
  { id: 20, name: 'Denmark', code: 'DEN', flag_emoji: '🇩🇰' },
  { id: 21, name: 'Serbia', code: 'SRB', flag_emoji: '🇷🇸' },
  { id: 22, name: 'Austria', code: 'AUT', flag_emoji: '🇦🇹' },
  { id: 23, name: 'Scotland', code: 'SCO', flag_emoji: '🏴󠁧󠁢󠁳󠁣󠁴󠁿' },
  { id: 24, name: 'United States', code: 'USA', flag_emoji: '🇺🇸' },
  { id: 25, name: 'Japan', code: 'JPN', flag_emoji: '🇯🇵' },
  { id: 26, name: 'Australia', code: 'AUS', flag_emoji: '🇦🇺' },
  { id: 27, name: 'South Korea', code: 'KOR', flag_emoji: '🇰🇷' },
  { id: 28, name: 'Turkey', code: 'TUR', flag_emoji: '🇹🇷' },
  { id: 29, name: 'Poland', code: 'POL', flag_emoji: '🇵🇱' },
  { id: 30, name: 'Chile', code: 'CHI', flag_emoji: '🇨🇱' },
  { id: 31, name: 'Ecuador', code: 'ECU', flag_emoji: '🇪🇨' },
  { id: 32, name: 'Peru', code: 'PER', flag_emoji: '🇵🇪' },
  { id: 33, name: 'Ghana', code: 'GHA', flag_emoji: '🇬🇭' },
  { id: 34, name: 'Egypt', code: 'EGY', flag_emoji: '🇪🇬' },
  { id: 35, name: 'Sweden', code: 'SWE', flag_emoji: '🇸🇪' },
  { id: 36, name: 'Switzerland', code: 'SUI', flag_emoji: '🇨🇭' },
  { id: 37, name: 'Russia', code: 'RUS', flag_emoji: '🇷🇺' },
  { id: 38, name: 'Ukraine', code: 'UKR', flag_emoji: '🇺🇦' },
  { id: 39, name: 'Greece', code: 'GRE', flag_emoji: '🇬🇷' },
  { id: 40, name: 'Czech Republic', code: 'CZE', flag_emoji: '🇨🇿' },
  { id: 41, name: 'Venezuela', code: 'VEN', flag_emoji: '🇻🇪' },
  { id: 42, name: 'Paraguay', code: 'PAR', flag_emoji: '🇵🇾' },
  { id: 43, name: 'Bolivia', code: 'BOL', flag_emoji: '🇧🇴' },
  { id: 44, name: 'Wales', code: 'WAL', flag_emoji: '🏴󠁧󠁢󠁷󠁬󠁳󠁿' },
  { id: 45, name: 'Northern Ireland', code: 'NIR', flag_emoji: '🇬🇧' },
]

export const COMPETITIONS_DATA = [
  // England
  { id: 1, name: 'Premier League', short_name: 'PL', type: 'league', country_id: 1, tier: 1, teams_count: 20, logo_emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', primary_color: '#3d195b' },
  { id: 2, name: 'FA Cup', short_name: 'FA', type: 'cup', country_id: 1, tier: 1, teams_count: 32, logo_emoji: '🏆', primary_color: '#c8102e' },
  { id: 3, name: 'EFL Cup', short_name: 'EFL', type: 'cup', country_id: 1, tier: 1, teams_count: 32, logo_emoji: '🥤', primary_color: '#e9c46a' },
  // Spain
  { id: 4, name: 'La Liga', short_name: 'LL', type: 'league', country_id: 2, tier: 1, teams_count: 20, logo_emoji: '🇪🇸', primary_color: '#e1251b' },
  { id: 5, name: 'Copa del Rey', short_name: 'CDR', type: 'cup', country_id: 2, tier: 1, teams_count: 32, logo_emoji: '👑', primary_color: '#c60b1e' },
  // Germany
  { id: 6, name: 'Bundesliga', short_name: 'BL', type: 'league', country_id: 3, tier: 1, teams_count: 18, logo_emoji: '🇩🇪', primary_color: '#d20515' },
  { id: 7, name: 'DFB-Pokal', short_name: 'DFB', type: 'cup', country_id: 3, tier: 1, teams_count: 32, logo_emoji: '🏆', primary_color: '#000000' },
  // Italy
  { id: 8, name: 'Serie A', short_name: 'SA', type: 'league', country_id: 4, tier: 1, teams_count: 20, logo_emoji: '🇮🇹', primary_color: '#008fd7' },
  { id: 9, name: 'Coppa Italia', short_name: 'CI', type: 'cup', country_id: 4, tier: 1, teams_count: 32, logo_emoji: '🏆', primary_color: '#009246' },
  // France
  { id: 10, name: 'Ligue 1', short_name: 'L1', type: 'league', country_id: 5, tier: 1, teams_count: 18, logo_emoji: '🇫🇷', primary_color: '#161c5a' },
  // Brazil
  { id: 11, name: 'Brasileirão Série A', short_name: 'BRA-A', type: 'league', country_id: 6, tier: 1, teams_count: 20, logo_emoji: '🇧🇷', primary_color: '#009c3b' },
  { id: 12, name: 'Copa do Brasil', short_name: 'CDB', type: 'cup', country_id: 6, tier: 1, teams_count: 32, logo_emoji: '🏆', primary_color: '#009c3b' },
  // Argentina
  { id: 13, name: 'Primera División', short_name: 'PD', type: 'league', country_id: 7, tier: 1, teams_count: 28, logo_emoji: '🇦🇷', primary_color: '#74acdf' },
  // Portugal
  { id: 14, name: 'Primeira Liga', short_name: 'PL-PT', type: 'league', country_id: 8, tier: 1, teams_count: 18, logo_emoji: '🇵🇹', primary_color: '#006600' },
  // Netherlands
  { id: 15, name: 'Eredivisie', short_name: 'ERE', type: 'league', country_id: 9, tier: 1, teams_count: 18, logo_emoji: '🇳🇱', primary_color: '#ff6600' },
  // International
  { id: 16, name: 'UEFA Champions League', short_name: 'UCL', type: 'continental', country_id: null, tier: 1, teams_count: 36, logo_emoji: '⭐', primary_color: '#1b2c5c' },
  { id: 17, name: 'UEFA Europa League', short_name: 'UEL', type: 'continental', country_id: null, tier: 2, teams_count: 36, logo_emoji: '🟠', primary_color: '#e36524' },
  { id: 18, name: 'UEFA Conference League', short_name: 'UECL', type: 'continental', country_id: null, tier: 3, teams_count: 36, logo_emoji: '🟢', primary_color: '#00a550' },
  { id: 19, name: 'Copa Libertadores', short_name: 'LIB', type: 'continental', country_id: null, tier: 1, teams_count: 32, logo_emoji: '🌟', primary_color: '#005398' },
  { id: 20, name: 'Copa Sudamericana', short_name: 'SUDA', type: 'continental', country_id: null, tier: 2, teams_count: 32, logo_emoji: '⚡', primary_color: '#b22222' },
  { id: 21, name: 'CAF Champions League', short_name: 'CAF-CL', type: 'continental', country_id: null, tier: 1, teams_count: 16, logo_emoji: '🌍', primary_color: '#008000' },
  { id: 22, name: 'FIFA Club World Cup', short_name: 'CWC', type: 'world', country_id: null, tier: 1, teams_count: 32, logo_emoji: '🌍', primary_color: '#004699' },
  { id: 23, name: 'Intercontinental Cup', short_name: 'ICC', type: 'world', country_id: null, tier: 1, teams_count: 8, logo_emoji: '🌐', primary_color: '#1b2c5c' },
]

// Club data: [id, name, short_name, country_id, competition_id, reputation, budget(M), stadium, capacity, founded, color1, color2, emoji]
export const CLUBS_DATA = [
  // Premier League (competition_id: 1)
  [1, 'Manchester City', 'Man City', 1, 1, 94, 200, 'Etihad Stadium', 53400, 1880, '#6CABDD', '#1C2C5B', '🔵'],
  [2, 'Arsenal', 'Arsenal', 1, 1, 90, 180, 'Emirates Stadium', 60704, 1886, '#EF0107', '#063672', '🔴'],
  [3, 'Liverpool', 'Liverpool', 1, 1, 93, 185, 'Anfield', 61276, 1892, '#C8102E', '#00B2A9', '🔴'],
  [4, 'Chelsea', 'Chelsea', 1, 1, 89, 190, 'Stamford Bridge', 40341, 1905, '#034694', '#DBA111', '🔵'],
  [5, 'Manchester United', 'Man Utd', 1, 1, 90, 195, 'Old Trafford', 74310, 1878, '#DA291C', '#FBE122', '🔴'],
  [6, 'Tottenham Hotspur', 'Spurs', 1, 1, 86, 150, 'Tottenham Hotspur Stadium', 62850, 1882, '#132257', '#FFFFFF', '⚪'],
  [7, 'Newcastle United', 'Newcastle', 1, 1, 83, 160, 'St. James\' Park', 52258, 1892, '#241F20', '#41B6E6', '⚫'],
  [8, 'Aston Villa', 'Aston Villa', 1, 1, 82, 140, 'Villa Park', 42749, 1874, '#95BFE5', '#670E36', '🟣'],
  [9, 'Brighton & Hove Albion', 'Brighton', 1, 1, 79, 120, 'Amex Stadium', 31800, 1901, '#0057B8', '#FFCD00', '🔵'],
  [10, 'West Ham United', 'West Ham', 1, 1, 78, 110, 'London Stadium', 60000, 1895, '#7A263A', '#1BB1E7', '🔵'],
  [11, 'Everton', 'Everton', 1, 1, 74, 90, 'Goodison Park', 39414, 1878, '#003399', '#FFFFFF', '🔵'],
  [12, 'Wolverhampton', 'Wolves', 1, 1, 73, 95, 'Molineux Stadium', 32050, 1877, '#FDB913', '#231F20', '🟡'],
  [13, 'Crystal Palace', 'C. Palace', 1, 1, 71, 85, 'Selhurst Park', 25486, 1905, '#1B458F', '#C4122E', '🦅'],
  [14, 'Brentford', 'Brentford', 1, 1, 70, 80, 'GTech Community Stadium', 17250, 1889, '#E30613', '#FBB80F', '🐝'],
  [15, 'Fulham', 'Fulham', 1, 1, 70, 82, 'Craven Cottage', 25700, 1879, '#CC0000', '#FFFFFF', '⚫'],
  [16, 'Nottingham Forest', 'Notts Forest', 1, 1, 71, 85, 'City Ground', 30332, 1865, '#DD0000', '#FFFFFF', '🔴'],
  [17, 'Bournemouth', 'Bournemouth', 1, 1, 68, 75, 'Vitality Stadium', 11364, 1899, '#DA291C', '#000000', '🍒'],
  [18, 'Leicester City', 'Leicester', 1, 1, 72, 90, 'King Power Stadium', 32261, 1884, '#003090', '#FDBE11', '🦊'],
  [19, 'Ipswich Town', 'Ipswich', 1, 1, 65, 70, 'Portman Road', 30311, 1878, '#3A64A3', '#FFFFFF', '🔵'],
  [20, 'Southampton', 'Southampton', 1, 1, 66, 72, 'St. Mary\'s Stadium', 32505, 1885, '#D71920', '#FFFFFF', '🔴'],

  // La Liga (competition_id: 4)
  [21, 'Real Madrid', 'Real Madrid', 2, 4, 97, 250, 'Estadio Santiago Bernabéu', 81044, 1902, '#FEBE10', '#FFFFFF', '👑'],
  [22, 'FC Barcelona', 'Barcelona', 2, 4, 95, 230, 'Camp Nou', 99354, 1899, '#A50044', '#004D98', '🔵'],
  [23, 'Atlético de Madrid', 'Atlético', 2, 4, 90, 170, 'Cívitas Metropolitano', 68456, 1903, '#272E61', '#CB3524', '🔴'],
  [24, 'Sevilla FC', 'Sevilla', 2, 4, 83, 130, 'Ramón Sánchez Pizjuán', 43883, 1890, '#D40000', '#FFFFFF', '⚪'],
  [25, 'Real Betis', 'Betis', 2, 4, 80, 120, 'Estadio Benito Villamarín', 60721, 1907, '#00954C', '#FFFFFF', '🟢'],
  [26, 'Valencia CF', 'Valencia', 2, 4, 78, 110, 'Estadio de Mestalla', 55000, 1919, '#FF7324', '#000000', '🦇'],
  [27, 'Athletic Club', 'Athletic', 2, 4, 79, 115, 'San Mamés', 53289, 1898, '#EE2523', '#FFFFFF', '🔴'],
  [28, 'Villarreal CF', 'Villarreal', 2, 4, 78, 110, 'Estadio de la Cerámica', 23500, 1923, '#FFE135', '#009FE3', '🟡'],
  [29, 'Real Sociedad', 'R. Sociedad', 2, 4, 77, 105, 'Estadio Reale Arena', 39500, 1909, '#1263A5', '#FFFFFF', '🔵'],
  [30, 'Celta de Vigo', 'Celta Vigo', 2, 4, 72, 85, 'Estadio de Balaídos', 29000, 1923, '#83B8E4', '#FFFFFF', '🔵'],
  [31, 'Getafe CF', 'Getafe', 2, 4, 68, 75, 'Coliseum Alfonso Pérez', 17700, 1983, '#004A9C', '#FFFFFF', '🔵'],
  [32, 'Rayo Vallecano', 'Rayo', 2, 4, 67, 72, 'Campo de Fútbol de Vallecas', 14708, 1924, '#CE0F1A', '#FFFFFF', '⚡'],
  [33, 'Osasuna', 'Osasuna', 2, 4, 67, 72, 'El Sadar', 23576, 1920, '#D3242B', '#03508E', '🔴'],
  [34, 'Las Palmas', 'Las Palmas', 2, 4, 65, 65, 'Gran Canaria', 32400, 1949, '#FFCC00', '#005DB9', '🟡'],
  [35, 'Girona FC', 'Girona', 2, 4, 72, 85, 'Estadi Montilivi', 13450, 1930, '#CD1A1C', '#E5E5E5', '🔴'],
  [36, 'RCD Espanyol', 'Espanyol', 2, 4, 69, 78, 'RCDE Stadium', 40000, 1900, '#004C9A', '#E2001A', '🔵'],
  [37, 'Deportivo Alavés', 'Alavés', 2, 4, 64, 65, 'Estadio de Mendizorroza', 19840, 1921, '#1B6EB7', '#FFFFFF', '🔵'],
  [38, 'RCD Mallorca', 'Mallorca', 2, 4, 65, 67, 'Estadi de Son Moix', 23142, 1916, '#FF0000', '#FFCC00', '🔴'],
  [39, 'UD Almería', 'Almería', 2, 4, 63, 62, 'Estadio de los Juegos Mediterráneos', 22000, 1989, '#FF0000', '#FFFFFF', '🔴'],
  [40, 'CA Osasuna', 'Leganés', 2, 4, 62, 60, 'Estadio Municipal de Butarque', 11454, 1928, '#1A4A8A', '#FFFFFF', '🔵'],

  // Bundesliga (competition_id: 6)
  [41, 'FC Bayern München', 'Bayern', 3, 6, 97, 240, 'Allianz Arena', 75024, 1900, '#DC052D', '#0066B2', '🔴'],
  [42, 'Borussia Dortmund', 'Dortmund', 3, 6, 91, 180, 'Signal Iduna Park', 81365, 1909, '#FDE100', '#000000', '🟡'],
  [43, 'RB Leipzig', 'RB Leipzig', 3, 6, 87, 160, 'Red Bull Arena', 47069, 2009, '#DD0741', '#00285A', '🔴'],
  [44, 'Bayer Leverkusen', 'Leverkusen', 3, 6, 87, 155, 'BayArena', 30210, 1904, '#E32221', '#000000', '🔴'],
  [45, 'Eintracht Frankfurt', 'Frankfurt', 3, 6, 82, 130, 'Deutsche Bank Park', 51500, 1899, '#E1000F', '#000000', '🦅'],
  [46, 'VfB Stuttgart', 'Stuttgart', 3, 6, 81, 125, 'MHPArena', 60441, 1893, '#E32219', '#FFFFFF', '🔴'],
  [47, 'Borussia Mönchengladbach', 'Gladbach', 3, 6, 78, 110, 'Borussia Park', 54010, 1900, '#000000', '#FFFFFF', '⚫'],
  [48, 'SC Freiburg', 'Freiburg', 3, 6, 76, 100, 'Europa-Park Stadion', 34700, 1904, '#CC2529', '#FFFFFF', '🔴'],
  [49, 'FC Augsburg', 'Augsburg', 3, 6, 70, 80, 'WWK Arena', 30660, 1907, '#BA3733', '#008000', '🔴'],
  [50, 'VfL Wolfsburg', 'Wolfsburg', 3, 6, 76, 110, 'Volkswagen Arena', 30000, 1945, '#65B32E', '#FFFFFF', '🟢'],
  [51, 'Union Berlin', 'Union Berlin', 3, 6, 73, 90, 'An der Alten Försterei', 22012, 1906, '#EB1923', '#005CA9', '🔴'],
  [52, 'Werder Bremen', 'Bremen', 3, 6, 73, 88, 'Weserstadion', 42358, 1899, '#1D9053', '#FFFFFF', '🟢'],
  [53, 'TSG Hoffenheim', 'Hoffenheim', 3, 6, 73, 90, 'PreZero Arena', 30150, 1899, '#1660A4', '#FFFFFF', '🔵'],
  [54, 'Mainz 05', 'Mainz', 3, 6, 70, 80, 'MEWA Arena', 33305, 1905, '#CF0E32', '#000000', '🔴'],
  [55, 'FC Heidenheim', 'Heidenheim', 3, 6, 67, 65, 'Voith-Arena', 15000, 1846, '#D4021D', '#FFFFFF', '🔴'],
  [56, 'FC Köln', 'Köln', 3, 6, 71, 83, 'RheinEnergieStadion', 50000, 1948, '#FF0000', '#FFFFFF', '🐐'],
  [57, 'Hamburger SV', 'Hamburg', 3, 6, 70, 80, 'Volksparkstadion', 57274, 1887, '#005BA3', '#FFFFFF', '🔵'],
  [58, 'Hertha BSC', 'Hertha', 3, 6, 68, 75, 'Olympiastadion', 74244, 1892, '#005CA9', '#FFFFFF', '🔵'],

  // Serie A (competition_id: 8)
  [59, 'Inter Milan', 'Inter', 4, 8, 93, 185, 'Giuseppe Meazza', 80018, 1908, '#010E80', '#000000', '🔵'],
  [60, 'AC Milan', 'AC Milan', 4, 8, 92, 190, 'Giuseppe Meazza', 80018, 1899, '#FB090B', '#000000', '🔴'],
  [61, 'Juventus', 'Juventus', 4, 8, 93, 200, 'Allianz Stadium', 41507, 1897, '#000000', '#FFFFFF', '⚫'],
  [62, 'Napoli', 'Napoli', 4, 8, 89, 165, 'Diego Armando Maradona', 54726, 1926, '#12A0C7', '#FFFFFF', '🔵'],
  [63, 'AS Roma', 'Roma', 4, 8, 86, 150, 'Olimpico', 72698, 1927, '#CC0000', '#F5D87E', '🔴'],
  [64, 'SS Lazio', 'Lazio', 4, 8, 83, 135, 'Olimpico', 72698, 1900, '#87D3F5', '#FFFFFF', '🔵'],
  [65, 'Atalanta', 'Atalanta', 4, 8, 85, 145, 'Gewiss Stadium', 24747, 1907, '#0000CC', '#000000', '🔵'],
  [66, 'Fiorentina', 'Fiorentina', 4, 8, 79, 110, 'Artemio Franchi', 43147, 1926, '#4F2683', '#FFFFFF', '🟣'],
  [67, 'Torino', 'Torino', 4, 8, 73, 90, 'Olimpico Grande Torino', 28177, 1906, '#8B1A1A', '#FFFFFF', '🔴'],
  [68, 'Udinese', 'Udinese', 4, 8, 70, 80, 'Bluenergy Stadium', 25144, 1896, '#000000', '#FFFFFF', '⚫'],
  [69, 'Bologna', 'Bologna', 4, 8, 75, 100, 'Renato Dall\'Ara', 38279, 1909, '#E32221', '#005AA0', '🔴'],
  [70, 'Genoa', 'Genoa', 4, 8, 68, 76, 'Luigi Ferraris', 36599, 1893, '#CC0000', '#001F60', '🔴'],
  [71, 'Cagliari', 'Cagliari', 4, 8, 67, 72, 'Unipol Domus', 16416, 1920, '#CD171A', '#5B72B6', '🔴'],
  [72, 'Hellas Verona', 'Verona', 4, 8, 66, 70, 'Marcantonio Bentegodi', 39311, 1903, '#173D97', '#FEDC00', '🔵'],
  [73, 'Lecce', 'Lecce', 4, 8, 65, 68, 'Via del Mare', 31533, 1908, '#FEDF01', '#D71920', '🟡'],
  [74, 'Monza', 'Monza', 4, 8, 68, 75, 'Stadio Brianteo', 18568, 1912, '#E32221', '#FFFFFF', '🔴'],
  [75, 'Empoli', 'Empoli', 4, 8, 64, 65, 'Stadio Carlo Castellani', 16284, 1920, '#009BD0', '#FFFFFF', '🔵'],
  [76, 'Sassuolo', 'Sassuolo', 4, 8, 68, 75, 'MAPEI Stadium', 21525, 1922, '#01640E', '#000000', '🟢'],
  [77, 'Frosinone', 'Frosinone', 4, 8, 60, 55, 'Stadio Benito Stirpe', 16227, 1928, '#FFED00', '#3B2F7E', '🟡'],
  [78, 'Salernitana', 'Salernitana', 4, 8, 60, 55, 'Stadio Arechi', 37843, 1919, '#8B0000', '#FFFFFF', '🔴'],

  // Ligue 1 (competition_id: 10)
  [79, 'Paris Saint-Germain', 'PSG', 5, 10, 95, 250, 'Parc des Princes', 47929, 1970, '#004170', '#DA291C', '🔵'],
  [80, 'Olympique de Marseille', 'Marseille', 5, 10, 85, 140, 'Orange Vélodrome', 67394, 1899, '#009BDE', '#FFFFFF', '🔵'],
  [81, 'Olympique Lyonnais', 'Lyon', 5, 10, 83, 130, 'Parc Olympique Lyonnais', 59186, 1950, '#112B56', '#D31245', '🔵'],
  [82, 'AS Monaco', 'Monaco', 5, 10, 82, 120, 'Stade Louis II', 18523, 1924, '#ED1C24', '#FFFFFF', '🔴'],
  [83, 'LOSC Lille', 'Lille', 5, 10, 79, 110, 'Stade Pierre-Mauroy', 50186, 1944, '#BB0A36', '#000000', '🔴'],
  [84, 'RC Lens', 'Lens', 5, 10, 75, 95, 'Stade Bollaert-Delelis', 38223, 1906, '#F9A227', '#BB0A36', '🟡'],
  [85, 'OGC Nice', 'Nice', 5, 10, 76, 100, 'Allianz Riviera', 35624, 1904, '#E20E18', '#000000', '🔴'],
  [86, 'Stade Rennais', 'Rennes', 5, 10, 76, 100, 'Roazhon Park', 29778, 1901, '#E00000', '#000000', '🔴'],
  [87, 'RC Strasbourg', 'Strasbourg', 5, 10, 70, 80, 'Stade de la Meinau', 29230, 1906, '#004D99', '#FFFFFF', '🔵'],
  [88, 'Stade de Reims', 'Reims', 5, 10, 68, 75, 'Auguste Delaune', 20975, 1931, '#E72D2C', '#FFFFFF', '🔴'],
  [89, 'Montpellier HSC', 'Montpellier', 5, 10, 68, 76, 'Stade de la Mosson', 32900, 1974, '#F47920', '#000030', '🟠'],
  [90, 'Stade Brestois', 'Brest', 5, 10, 68, 76, 'Stade Francis-Le Blé', 15097, 1903, '#BB0A36', '#FFFFFF', '🔴'],
  [91, 'Girondins de Bordeaux', 'Bordeaux', 5, 10, 70, 80, 'Matmut Atlantique', 42115, 1881, '#001F5B', '#FFFFFF', '🔵'],
  [92, 'FC Nantes', 'Nantes', 5, 10, 70, 80, 'Stade de la Beaujoire', 37473, 1943, '#FFCC00', '#000000', '🟡'],
  [93, 'Toulouse FC', 'Toulouse', 5, 10, 67, 72, 'Stadium Municipal', 33150, 1937, '#6E006F', '#FFFFFF', '🟣'],
  [94, 'Clermont Foot', 'Clermont', 5, 10, 63, 60, 'Stade Gabriel-Montpied', 11954, 1911, '#FF0000', '#6666FF', '🔴'],
  [95, 'Metz', 'Metz', 5, 10, 63, 60, 'Stade Saint-Symphorien', 26666, 1932, '#8B1A1A', '#FFFFFF', '🔴'],
  [96, 'Lorient', 'Lorient', 5, 10, 64, 65, 'Stade du Moustoir', 18500, 1926, '#F7A500', '#000000', '🟡'],

  // Brasileirão (competition_id: 11)
  [97, 'Flamengo', 'Flamengo', 6, 11, 90, 150, 'Maracanã', 78838, 1895, '#E60026', '#000000', '🔴'],
  [98, 'Palmeiras', 'Palmeiras', 6, 11, 89, 145, 'Allianz Parque', 43713, 1914, '#006633', '#FFFFFF', '🟢'],
  [99, 'Fluminense', 'Fluminense', 6, 11, 82, 100, 'Maracanã', 78838, 1902, '#990000', '#3D6833', '🔴'],
  [100, 'Corinthians', 'Corinthians', 6, 11, 85, 120, 'Neo Química Arena', 49205, 1910, '#000000', '#FFFFFF', '⚫'],
  [101, 'São Paulo', 'São Paulo', 6, 11, 83, 110, 'MorumBIS', 72000, 1930, '#E20E18', '#000000', '🔴'],
  [102, 'Atlético Mineiro', 'Atlético-MG', 6, 11, 85, 120, 'Arena MRV', 46000, 1908, '#000000', '#FFFFFF', '⚫'],
  [103, 'Santos', 'Santos', 6, 11, 76, 85, 'Estádio Vila Belmiro', 15964, 1912, '#FFFFFF', '#000000', '⚪'],
  [104, 'Cruzeiro', 'Cruzeiro', 6, 11, 78, 90, 'Estádio Mineirão', 61846, 1921, '#00308F', '#FFFFFF', '🔵'],
  [105, 'Grêmio', 'Grêmio', 6, 11, 80, 95, 'Arena do Grêmio', 55000, 1903, '#3A5DAE', '#000000', '🔵'],
  [106, 'Internacional', 'Internacional', 6, 11, 80, 95, 'Beira-Rio', 50128, 1909, '#E5000B', '#FFFFFF', '🔴'],
  [107, 'Botafogo', 'Botafogo', 6, 11, 78, 90, 'Nilton Santos', 46000, 1894, '#000000', '#FFFFFF', '⚫'],
  [108, 'Vasco da Gama', 'Vasco', 6, 11, 75, 80, 'São Januário', 21880, 1898, '#000000', '#FFFFFF', '⚫'],
  [109, 'Bahia', 'Bahia', 6, 11, 72, 72, 'Arena Fonte Nova', 47907, 1931, '#0038A8', '#FFFFFF', '🔵'],
  [110, 'Fortaleza', 'Fortaleza', 6, 11, 71, 70, 'Arena Castelão', 63903, 1918, '#001B6E', '#B00202', '🔵'],
  [111, 'Athletico Paranaense', 'Athletico-PR', 6, 11, 73, 75, 'Arena da Baixada', 42372, 1924, '#CC0000', '#000000', '🔴'],
  [112, 'Coritiba', 'Coritiba', 6, 11, 68, 65, 'Couto Pereira', 42400, 1909, '#00743B', '#FFFFFF', '🟢'],
  [113, 'Red Bull Bragantino', 'Bragantino', 6, 11, 72, 72, 'Estádio Nabi Abi Chedid', 23099, 1928, '#E21B2A', '#FFFFFF', '🔴'],
  [114, 'Cuiabá', 'Cuiabá', 6, 11, 65, 60, 'Arena Pantanal', 42968, 2001, '#FCC200', '#000000', '🟡'],
  [115, 'RB Brasil', 'RB Brasil', 6, 11, 63, 55, 'Estádio Moisés Lucarelli', 19100, 2007, '#D10A11', '#FEDF01', '🔴'],
  [116, 'Goiás', 'Goiás', 6, 11, 65, 60, 'Estádio Serra Dourada', 35000, 1943, '#009B55', '#FFFFFF', '🟢'],
]

// Player name pools by nationality
export const NAME_POOLS: Record<number, { first: string[]; last: string[] }> = {
  1: { // England
    first: ['Jack', 'Harry', 'James', 'Oliver', 'Liam', 'Noah', 'Alfie', 'George', 'Charlie', 'William', 'Ben', 'Luke', 'Jordan', 'Marcus', 'Mason'],
    last: ['Smith', 'Johnson', 'Williams', 'Jones', 'Brown', 'Taylor', 'Wilson', 'Davies', 'Evans', 'Thomas', 'Walker', 'White', 'Thompson', 'Martin', 'Clarke']
  },
  2: { // Spain
    first: ['Alejandro', 'Carlos', 'Diego', 'Fernando', 'Javier', 'Juan', 'Luis', 'Manuel', 'Miguel', 'Pablo', 'Rafael', 'Sergio', 'Álvaro', 'Marco', 'Dani'],
    last: ['García', 'Martínez', 'López', 'González', 'Rodríguez', 'Fernández', 'Sánchez', 'Pérez', 'Ramírez', 'Torres', 'Moreno', 'Jiménez', 'Ruiz', 'Hernández', 'Díaz']
  },
  3: { // Germany
    first: ['Thomas', 'Marco', 'Leon', 'Lukas', 'Felix', 'Julian', 'Jonas', 'Niklas', 'Florian', 'Kai', 'Joshua', 'Leroy', 'Ilkay', 'Manuel', 'Timo'],
    last: ['Müller', 'Schmidt', 'Schneider', 'Fischer', 'Meyer', 'Weber', 'Wagner', 'Becker', 'Schulz', 'Hoffmann', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf']
  },
  4: { // Italy
    first: ['Alessandro', 'Luca', 'Marco', 'Matteo', 'Federico', 'Davide', 'Lorenzo', 'Nicola', 'Stefano', 'Andrea', 'Giovanni', 'Giacomo', 'Simone', 'Francesco', 'Emiliano'],
    last: ['Rossi', 'Ferrari', 'Russo', 'Bianchi', 'Colombo', 'Brambilla', 'Romano', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Costa']
  },
  5: { // France
    first: ['Hugo', 'Kylian', 'Antoine', 'Raphaël', 'Corentin', 'Olivier', 'Karim', 'Kingsley', 'Ousmane', 'Presnel', 'Clément', 'William', 'Ferland', 'Jules', 'Aurélien'],
    last: ['Martin', 'Bernard', 'Thomas', 'Robert', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Roux', 'Fournier', 'Faure', 'Girard']
  },
  6: { // Brazil
    first: ['Gabriel', 'Lucas', 'Vinícius', 'Rafael', 'Bruno', 'Thiago', 'Rodrigo', 'Felipe', 'Pedro', 'André', 'Douglas', 'Fabricio', 'Éverton', 'Matheus', 'Endrick'],
    last: ['Silva', 'Santos', 'Oliveira', 'Souza', 'Lima', 'Pereira', 'Costa', 'Rodrigues', 'Alves', 'Nascimento', 'Ferreira', 'Carvalho', 'Gomes', 'Dias', 'Araújo']
  },
  7: { // Argentina
    first: ['Lionel', 'Rodrigo', 'Leandro', 'Ángel', 'Alexis', 'Nicolás', 'Ezequiel', 'Paulo', 'Lautaro', 'Julián', 'Alejandro', 'Marcos', 'Germán', 'Federico', 'Facundo'],
    last: ['González', 'Fernández', 'Rodríguez', 'García', 'López', 'Martínez', 'Sánchez', 'Romero', 'Torres', 'Álvarez', 'Molina', 'De Paul', 'Enzo', 'Mac Allister', 'Dybala']
  },
  8: { // Portugal
    first: ['Cristiano', 'Bruno', 'João', 'Rúben', 'Bernardo', 'Diogo', 'Raphaël', 'Nuno', 'André', 'Gonçalo', 'Vitinha', 'Mário', 'Nelson', 'Renato', 'Palhinha'],
    last: ['Silva', 'Santos', 'Pereira', 'Costa', 'Fernandes', 'Dias', 'Guerreiro', 'Soares', 'Carvalho', 'Neto', 'Vieira', 'Rodrigues', 'Almeida', 'Pinto', 'Gomes']
  },
  9: { // Netherlands
    first: ['Virgil', 'Frenkie', 'Memphis', 'Matthijs', 'Donny', 'Stefan', 'Georginio', 'Ryan', 'Cody', 'Daley', 'Xavi', 'Nathan', 'Teun', 'Marten', 'Wout'],
    last: ['van Dijk', 'de Jong', 'Depay', 'de Ligt', 'van de Beek', 'de Vrij', 'Wijnaldum', 'Gravenberch', 'Gakpo', 'Blind', 'Simons', 'Aké', 'Koopmeiners', 'de Roon', 'Weghorst']
  },
  14: { // Nigeria
    first: ['Victor', 'Alex', 'Wilfred', 'Cyriel', 'Moses', 'Odion', 'Samuel', 'Emmanuel', 'Ahmed', 'Kelechi', 'Uche', 'Leon', 'Taiwo', 'Terem', 'Zaidu'],
    last: ['Osimhen', 'Iwobi', 'Ndidi', 'Dessers', 'Simon', 'Ighalo', 'Chukwueze', 'Dennis', 'Musa', 'Iheanacho', 'Nwachukwu', 'Bailey', 'Awoniyi', 'Moffi', 'Sanusi']
  },
}

// Default name pool for unspecified nationalities
export const DEFAULT_NAMES = {
  first: ['Alex', 'David', 'Michael', 'Daniel', 'Robert', 'Kevin', 'Patrick', 'Antoine', 'Mohamed', 'Sadio', 'Riyad', 'Hakim', 'Son', 'Takehiro', 'Christian'],
  last: ['Anderson', 'Johnson', 'Williams', 'Brown', 'Davis', 'Wilson', 'Moore', 'Taylor', 'Harris', 'Jackson', 'Martin', 'Thompson', 'White', 'Lewis', 'Robinson']
}

// Club shirt positions assignment
export const POSITION_JERSEY: Record<string, number> = {
  'GK': 1, 'RB': 2, 'CB_L': 5, 'CB_R': 6, 'LB': 3,
  'CDM_L': 4, 'CDM_R': 8, 'CM_L': 7, 'CM': 8, 'CM_R': 10,
  'CAM': 10, 'RM': 7, 'LM': 11, 'RW': 7, 'LW': 11,
  'ST': 9, 'ST_L': 9, 'ST_R': 11, 'CF': 10,
}
