export const WRAPPED_MEDIA_CITIES = [
  // Alberta
  'Calgary',
  'Edmonton',
  'Red Deer',
  'Lethbridge',
  'Airdrie',
  'Medicine Hat',

  // British Columbia
  'Vancouver',
  'Surrey',
  'Burnaby',
  'Richmond',
  'Kelowna',
  'Abbotsford',
  'Victoria',

  // Ontario
  'Toronto',
  'Mississauga',
  'Brampton',
  'Hamilton',
  'London',
  'Markham',
  'Vaughan',
  'Kitchener',
  'Windsor',
  'Ottawa',
  'Scarborough',

  // Quebec
  'Montreal',
  'Quebec City',
  'Laval',
  'Gatineau',

  // Manitoba
  'Winnipeg',

  // Saskatchewan
  'Saskatoon',
  'Regina',

  // Nova Scotia
  'Halifax',

  // New Brunswick
  'Moncton',
  'Fredericton',
  'Saint John',

  // Newfoundland
  "St. John's",
] as const;

export type WrappedCity = (typeof WRAPPED_MEDIA_CITIES)[number];
