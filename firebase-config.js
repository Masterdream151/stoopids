/* Turns on accounts. Same Firebase project as Dragon Dash, so one login works in both games.
   These values are public on purpose: what keeps saves private is firestore.rules. */
self.FIREBASE = {
  apiKey: 'AIzaSyDVkENitfKTI8ychbd_CIzF4AY4DyR83Pc',
  projectId: 'dragon-dash-remix',
  saves: 'stoopids',
  sharedWith: 'Dragon Dash',
  alsoErase: ['saves']
};
