/** Places buyers often measure from. Coordinates are the main entrance or centre. Shared by server/nearby.ts and the app. */
export const LANDMARKS: Record<string, { name: string; lat: number; lng: number }> = {
  rdu: { name: 'RDU Airport', lat: 35.8776, lng: -78.7875 },
  downtown_raleigh: { name: 'Downtown Raleigh', lat: 35.7804, lng: -78.6391 },
  downtown_durham: { name: 'Downtown Durham', lat: 35.994, lng: -78.8986 },
  rtp: { name: 'Research Triangle Park', lat: 35.8992, lng: -78.8636 },
  unc_chapel_hill: { name: 'UNC Chapel Hill', lat: 35.9049, lng: -79.0469 },
  nc_state: { name: 'NC State University', lat: 35.7847, lng: -78.6821 },
  duke: { name: 'Duke University Hospital', lat: 36.0071, lng: -78.9378 },
  wakemed: { name: 'WakeMed Raleigh', lat: 35.7856, lng: -78.5854 },
  unc_rex: { name: 'UNC Rex Hospital', lat: 35.8176, lng: -78.704 },
}

/** Readable names for the place categories the server can look up. */
export const CATEGORY_LABEL: Record<string, string> = {
  school: 'a school',
  preschool: 'a daycare',
  college: 'a college',
  hospital: 'a hospital',
  urgent_care: 'urgent care',
  clinic: 'a clinic',
  pharmacy: 'a pharmacy',
  grocery: 'a grocery store',
  park: 'a park',
  fire_station: 'a fire station',
}
