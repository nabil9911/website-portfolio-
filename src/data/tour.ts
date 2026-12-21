export const names = {
  garden:'Front garden', gallery:'The gallery', 'living-room':'Living room',
  stairs:'Stair hall', kitchen:'Kitchen', upstairs:'Upstairs', bathroom:'Bathroom', bedroom:'Nabil’s room',
  'garden-path':'Garden path', 'sea-garden':'Sea garden',
};
export type Room = keyof typeof names;

// Scrolling follows the staircase. Side trips start at an open passage or
// a door, and scrolling back to the junction restores the walk upstairs.
const main:Room[] = ['garden','gallery','living-room','stairs','upstairs','bedroom'];
const coast:Room[] = ['garden-path','sea-garden'];
export const routes = {
  main,
  kitchen: [...main.slice(0,4), 'kitchen'],
  bathroom: [...main.slice(0,5), 'bathroom'],
  terrace: [...main.slice(0,3), ...coast],
  outside: ['garden', ...coast],
} satisfies Record<string, Room[]>;
export type Route = keyof typeof routes;

export function routeTo(room:Room, outside:boolean):Route {
  if(room==='kitchen'||room==='bathroom')return room;
  if(coast.includes(room))return outside?'outside':'terrace';
  return 'main';
}

// Coordinates of the door leaves in the 1672 × 941 illustrations.
export const doors = {
  // The kitchen wall continues past the right edge of the salon.
  kitchen: { source:'stairs', x:1672+42, sourceX:1202, y:304, width:190, height:449 },
  bathroom: { source:'landing', x:465, y:292, width:190, height:456 },
  bedroom: { source:'landing', x:1028, y:292, width:188, height:456 },
};
export type Door = keyof typeof doors;
