// Scroll visits each side room and returns to its hall. A door click takes
// the direct path, skipping side trips which would end at the same spot.
export const itinerary = ['garden','gallery','living-room','stairs','kitchen','stairs','upstairs','bathroom','upstairs','bedroom'] as const;
export type Room = typeof itinerary[number];

export const names:Record<Room,string> = {
  garden:'Front garden', gallery:'The gallery', 'living-room':'Living room',
  stairs:'Stair hall', kitchen:'Kitchen', upstairs:'Upstairs', bathroom:'Bathroom', bedroom:'Nabil’s room',
};

// Coordinates of the door leaves in the 1672 × 941 illustrations.
export const doors = {
  stairs: { source:'living-room', x:1043, y:354, width:157, height:384 },
  kitchen: { source:'stairs', x:1202, y:304, width:190, height:449 },
  bathroom: { source:'landing', x:465, y:292, width:190, height:456 },
  bedroom: { source:'landing', x:1028, y:292, width:188, height:456 },
};
export type Door = keyof typeof doors;

export function pathTo(from:number, destination:Room) {
  const stops=itinerary.map((name,i)=>({name,i})).filter(s=>s.name===destination);
  const to=stops.sort((a,b)=>Math.abs(a.i-from)-Math.abs(b.i-from) || b.i-a.i)[0].i;
  const direction=Math.sign(to-from);
  const turns:number[]=[];
  for(let i=Math.ceil(Math.min(from,to)); i+2<=Math.max(from,to); i++){
    if(itinerary[i]===itinerary[i+2])turns.push(direction===1?i:i+2);
  }
  if(direction<0)turns.reverse();
  const length=Math.abs(to-from)-2*turns.length;
  return { to, length, sample(u:number) {
    let position=from+direction*u*length;
    for(const turn of turns)if((position-turn)*direction>=0)position+=2*direction;
    return position;
  }};
}
