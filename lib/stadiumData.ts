/** FIFA World Cup 2026 — Stadium wayfinding data
 *  Real gate names + realistic facility layouts per stadium.
 *  Coordinates are on a 600×500 SVG viewBox.
 */

export type NodeType = "gate"|"food"|"restroom"|"medical"|"merch"|"access"|"section"|"concourse"|"pitch";

export interface StadiumNode {
  x: number; y: number; label: string; type: NodeType;
}

export interface StadiumDef {
  name: string;
  city: string;
  country: string;
  capacity: string;
  shape: "oval"|"rect"|"horseshoe";
  nodes: Record<string, StadiumNode>;
  edges: [string, string, number][];
  crowd: Record<string, "low"|"medium"|"high">;
}

// ─── Helper to build standard 4-gate oval layout ─────────────────────────────
function oval4(gates: [string,string,string,string], extras: Record<string,StadiumNode>): Record<string,StadiumNode> {
  const [gN,gE,gS,gW] = gates;
  return {
    [gN]: {x:300,y:30,  label:gN, type:"gate"},
    [gE]: {x:545,y:245, label:gE, type:"gate"},
    [gS]: {x:300,y:460, label:gS, type:"gate"},
    [gW]: {x:55, y:245, label:gW, type:"gate"},
    "concourse-n": {x:300,y:95,  label:"North Concourse", type:"concourse"},
    "concourse-e": {x:475,y:245, label:"East Concourse",  type:"concourse"},
    "concourse-s": {x:300,y:405, label:"South Concourse", type:"concourse"},
    "concourse-w": {x:125,y:245, label:"West Concourse",  type:"concourse"},
    "pitch":       {x:300,y:250, label:"Pitch",           type:"pitch"},
    ...extras,
  };
}

function oval4Edges(gN:string,gE:string,gS:string,gW:string, extraEdges:[string,string,number][]=[]):[string,string,number][] {
  return [
    [gN,"concourse-n",1],[gE,"concourse-e",1],[gS,"concourse-s",1],[gW,"concourse-w",1],
    ["concourse-n","concourse-e",2],["concourse-e","concourse-s",2],
    ["concourse-s","concourse-w",2],["concourse-w","concourse-n",2],
    ["concourse-n","pitch",3],["concourse-s","pitch",3],
    ...extraEdges,
  ];
}

// ─── STADIUMS ─────────────────────────────────────────────────────────────────

export const STADIUMS: Record<string, StadiumDef> = {

  "MetLife Stadium": {
    name:"MetLife Stadium", city:"East Rutherford, NJ", country:"USA", capacity:"82,500", shape:"oval",
    nodes: oval4(["Pepsi Gate (North)","Verizon Gate (East)","Bud Light Gate (South)","HCLTech Gate (West)"], {
      "food-ne":   {x:445,y:115, label:"Food Court NE",    type:"food"},
      "food-sw":   {x:155,y:375, label:"Food Court SW",    type:"food"},
      "rest-n":    {x:300,y:135, label:"Restrooms North",  type:"restroom"},
      "rest-s":    {x:300,y:365, label:"Restrooms South",  type:"restroom"},
      "medical":   {x:90, y:315, label:"Medical Aid",      type:"medical"},
      "merch":     {x:480,y:370, label:"Merchandise",      type:"merch"},
      "access":    {x:110,y:160, label:"Accessibility Hub",type:"access"},
      "sec-101":   {x:200,y:205, label:"Section 101-120",  type:"section"},
      "sec-228":   {x:400,y:205, label:"Section 228-250",  type:"section"},
    }),
    edges: oval4Edges("Pepsi Gate (North)","Verizon Gate (East)","Bud Light Gate (South)","HCLTech Gate (West)",[
      ["concourse-n","food-ne",1.5],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","sec-101",2],["concourse-e","sec-228",1.5],
    ]),
    crowd:{"Pepsi Gate (North)":"high","Verizon Gate (East)":"medium","food-ne":"high","concourse-n":"high"},
  },

  "SoFi Stadium": {
    name:"SoFi Stadium", city:"Inglewood, CA", country:"USA", capacity:"70,240", shape:"oval",
    nodes: oval4(["Gate 1 (North)","Gate 3 (East)","Gate 5 (South)","Gate 7 (West)"], {
      "peristyle":  {x:300,y:155, label:"Peristyle (Plaza)",type:"concourse"},
      "food-e":     {x:450,y:130, label:"Trident Food Hall",type:"food"},
      "food-w":     {x:150,y:370, label:"West Food Court",  type:"food"},
      "rest-n":     {x:390,y:110, label:"Restrooms N",      type:"restroom"},
      "rest-s":     {x:210,y:390, label:"Restrooms S",      type:"restroom"},
      "medical":    {x:80, y:310, label:"First Aid",        type:"medical"},
      "merch":      {x:490,y:350, label:"Official Shop",    type:"merch"},
      "access":     {x:115,y:165, label:"ADA Entry",        type:"access"},
      "sec-100s":   {x:210,y:210, label:"Sections 100s",    type:"section"},
      "sec-200s":   {x:390,y:210, label:"Sections 200s",    type:"section"},
    }),
    edges: oval4Edges("Gate 1 (North)","Gate 3 (East)","Gate 5 (South)","Gate 7 (West)",[
      ["concourse-n","peristyle",1],["peristyle","food-e",1],["peristyle","rest-n",1],
      ["concourse-e","food-e",1],["concourse-e","merch",1.5],
      ["concourse-w","food-w",1],["concourse-w","access",1],
      ["concourse-s","rest-s",1],["concourse-w","medical",1],
      ["concourse-n","sec-100s",1.5],["concourse-e","sec-200s",1.5],
    ]),
    crowd:{"Gate 1 (North)":"medium","Gate 3 (East)":"high","food-e":"high","concourse-e":"high"},
  },

  "AT&T Stadium": {
    name:"AT&T Stadium", city:"Arlington, TX", country:"USA", capacity:"80,000", shape:"rect",
    nodes: oval4(["Gate A (North)","Gate C (East)","Gate E (South)","Gate F (West)"], {
      "atrium":    {x:300,y:130, label:"North Atrium",    type:"concourse"},
      "food-ne":   {x:430,y:120, label:"Food Court NE",   type:"food"},
      "food-sw":   {x:170,y:380, label:"Food Court SW",   type:"food"},
      "rest-n":    {x:200,y:130, label:"Restrooms N",     type:"restroom"},
      "rest-s":    {x:400,y:370, label:"Restrooms S",     type:"restroom"},
      "medical":   {x:85, y:310, label:"Medical Station", type:"medical"},
      "merch":     {x:500,y:360, label:"Pro Shop",        type:"merch"},
      "access":    {x:110,y:170, label:"ADA Gate",        type:"access"},
      "scoreboard":{x:300,y:200, label:"AT&T Video Board",type:"section"},
      "sec-100s":  {x:210,y:250, label:"Sections 100-130",type:"section"},
    }),
    edges: oval4Edges("Gate A (North)","Gate C (East)","Gate E (South)","Gate F (West)",[
      ["concourse-n","atrium",1],["atrium","food-ne",1],["atrium","rest-n",1],
      ["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-w","access",1],["concourse-w","medical",1],
      ["concourse-s","food-sw",1],["concourse-s","rest-s",1],
      ["concourse-n","sec-100s",2],
    ]),
    crowd:{"Gate A (North)":"high","Gate C (East)":"medium","food-ne":"high"},
  },

  "Levi's Stadium": {
    name:"Levi's Stadium", city:"Santa Clara, CA", country:"USA", capacity:"68,500", shape:"rect",
    nodes: oval4(["North Fan Plaza","South Entry","East Gate","West Gate"], {
      "nfl-shop":  {x:460,y:100, label:"NFL Shop",       type:"merch"},
      "food-n":    {x:170,y:110, label:"Tacos de Rancho",type:"food"},
      "food-s":    {x:440,y:390, label:"South Food Hall", type:"food"},
      "rest-n":    {x:300,y:135, label:"Restrooms N",    type:"restroom"},
      "rest-s":    {x:300,y:365, label:"Restrooms S",    type:"restroom"},
      "medical":   {x:90, y:310, label:"First Aid",      type:"medical"},
      "access":    {x:110,y:165, label:"ADA Access",     type:"access"},
      "sap-tower": {x:450,y:200, label:"SAP Tower Club", type:"section"},
      "sec-100s":  {x:200,y:240, label:"Sections 100s",  type:"section"},
    }),
    edges: oval4Edges("North Fan Plaza","South Entry","East Gate","West Gate",[
      ["concourse-n","nfl-shop",1.5],["concourse-n","food-n",1],
      ["concourse-e","nfl-shop",1],["concourse-e","sap-tower",1.5],
      ["concourse-s","food-s",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","rest-n",1],["concourse-n","sec-100s",2],
    ]),
    crowd:{"North Fan Plaza":"high","East Gate":"medium","nfl-shop":"medium"},
  },

  "Hard Rock Stadium": {
    name:"Hard Rock Stadium", city:"Miami Gardens, FL", country:"USA", capacity:"65,326", shape:"oval",
    nodes: oval4(["Gate G (North)","Gate A (East)","Gate D (South)","Gate F (West)"], {
      "food-ne":  {x:445,y:115, label:"Shula's Grill",   type:"food"},
      "food-sw":  {x:155,y:375, label:"Brickell Bites",  type:"food"},
      "rest-n":   {x:390,y:135, label:"Restrooms N",     type:"restroom"},
      "rest-s":   {x:210,y:365, label:"Restrooms S",     type:"restroom"},
      "medical":  {x:90, y:310, label:"Medical Center",  type:"medical"},
      "merch":    {x:480,y:365, label:"Fan Shop",        type:"merch"},
      "access":   {x:110,y:160, label:"ADA Hub",         type:"access"},
      "sec-100s": {x:200,y:215, label:"Sections 100-140",type:"section"},
      "sec-400s": {x:400,y:215, label:"Sections 400-440",type:"section"},
    }),
    edges: oval4Edges("Gate G (North)","Gate A (East)","Gate D (South)","Gate F (West)",[
      ["concourse-n","food-ne",1],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","sec-100s",1.5],["concourse-e","sec-400s",1.5],
    ]),
    crowd:{"Gate A (East)":"high","Gate G (North)":"medium","food-ne":"high"},
  },

  "Gillette Stadium": {
    name:"Gillette Stadium", city:"Foxborough, MA", country:"USA", capacity:"65,878", shape:"rect",
    nodes: oval4(["Gate A (North)","Gate C (East)","Gate E (South)","Gate B (West)"], {
      "lighthouse": {x:300,y:80,  label:"Lighthouse Tower",type:"concourse"},
      "food-n":     {x:430,y:115, label:"Patriot Place Food",type:"food"},
      "food-s":     {x:170,y:385, label:"South Concessions",type:"food"},
      "rest-n":     {x:200,y:130, label:"Restrooms N",      type:"restroom"},
      "rest-s":     {x:400,y:370, label:"Restrooms S",      type:"restroom"},
      "medical":    {x:90, y:305, label:"First Aid",        type:"medical"},
      "merch":      {x:490,y:350, label:"Pro Shop",         type:"merch"},
      "access":     {x:115,y:165, label:"ADA Entry",        type:"access"},
      "sec-100s":   {x:215,y:245, label:"Sections 100-130", type:"section"},
    }),
    edges: oval4Edges("Gate A (North)","Gate C (East)","Gate E (South)","Gate B (West)",[
      ["concourse-n","lighthouse",1],["lighthouse","food-n",1],
      ["concourse-e","food-n",1],["concourse-e","merch",1.5],
      ["concourse-w","food-s",1.5],["concourse-w","access",1],["concourse-w","medical",1],
      ["concourse-s","food-s",1],["concourse-s","rest-s",1],
      ["concourse-n","rest-n",1],["concourse-n","sec-100s",2],
    ]),
    crowd:{"Gate A (North)":"high","Gate C (East)":"medium","lighthouse":"medium"},
  },

  "Arrowhead Stadium": {
    name:"Arrowhead Stadium", city:"Kansas City, MO", country:"USA", capacity:"76,416", shape:"horseshoe",
    nodes: oval4(["Gate 1 (North)","Gate 2 (East)","Gate 4 (South)","Gate 3 (West)"], {
      "red-zone":  {x:300,y:100, label:"Red Zone",        type:"concourse"},
      "food-e":    {x:450,y:130, label:"BBQ Court East",  type:"food"},
      "food-w":    {x:150,y:370, label:"BBQ Court West",  type:"food"},
      "rest-n":    {x:390,y:120, label:"Restrooms N",     type:"restroom"},
      "rest-s":    {x:210,y:380, label:"Restrooms S",     type:"restroom"},
      "medical":   {x:85, y:310, label:"Medical Aid",     type:"medical"},
      "merch":     {x:490,y:355, label:"Chiefs Shop",     type:"merch"},
      "access":    {x:110,y:165, label:"ADA Access",      type:"access"},
      "sec-100s":  {x:205,y:240, label:"Sections 100-130",type:"section"},
      "sec-300s":  {x:395,y:240, label:"Sections 300-330",type:"section"},
    }),
    edges: oval4Edges("Gate 1 (North)","Gate 2 (East)","Gate 4 (South)","Gate 3 (West)",[
      ["concourse-n","red-zone",1],["red-zone","food-e",1],["red-zone","rest-n",1],
      ["concourse-e","food-e",1],["concourse-e","merch",1.5],["concourse-e","sec-300s",1.5],
      ["concourse-w","food-w",1],["concourse-w","access",1],["concourse-w","medical",1],
      ["concourse-s","food-w",1],["concourse-s","rest-s",1],
      ["concourse-n","sec-100s",2],
    ]),
    crowd:{"Gate 1 (North)":"high","Gate 2 (East)":"high","food-e":"high"},
  },

  "Rose Bowl": {
    name:"Rose Bowl", city:"Pasadena, CA", country:"USA", capacity:"92,542", shape:"oval",
    nodes: oval4(["Gate H (North)","Gate A (East)","Gate E (South)","Gate G (West)"], {
      "food-ne":  {x:445,y:110, label:"Pasadena Eats NE",type:"food"},
      "food-sw":  {x:155,y:380, label:"Food Village SW", type:"food"},
      "rest-n":   {x:300,y:130, label:"Restrooms N",     type:"restroom"},
      "rest-s":   {x:300,y:370, label:"Restrooms S",     type:"restroom"},
      "medical":  {x:88, y:310, label:"Medical Aid",     type:"medical"},
      "merch":    {x:485,y:365, label:"Rose Bowl Shop",  type:"merch"},
      "access":   {x:110,y:160, label:"ADA Access",      type:"access"},
      "sec-1-10": {x:205,y:215, label:"Sections 1-10",   type:"section"},
      "sec-11-20":{x:395,y:215, label:"Sections 11-20",  type:"section"},
    }),
    edges: oval4Edges("Gate H (North)","Gate A (East)","Gate E (South)","Gate G (West)",[
      ["concourse-n","food-ne",1.5],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","sec-1-10",1.5],["concourse-e","sec-11-20",1.5],
    ]),
    crowd:{"Gate H (North)":"medium","Gate A (East)":"high","food-ne":"high"},
  },

  "Seattle's Lumen Field": {
    name:"Lumen Field", city:"Seattle, WA", country:"USA", capacity:"68,740", shape:"rect",
    nodes: oval4(["Gate A (North)","Gate D (East)","Gate B (South)","Gate C (West)"], {
      "food-ne":  {x:445,y:115, label:"Pike Place Bites",type:"food"},
      "food-sw":  {x:155,y:375, label:"South Market",   type:"food"},
      "rest-n":   {x:300,y:130, label:"Restrooms N",    type:"restroom"},
      "rest-s":   {x:300,y:370, label:"Restrooms S",    type:"restroom"},
      "medical":  {x:90, y:305, label:"First Aid",      type:"medical"},
      "merch":    {x:485,y:365, label:"Seahawks Shop",  type:"merch"},
      "access":   {x:110,y:160, label:"ADA Entry",      type:"access"},
      "sec-100s": {x:205,y:215, label:"Sections 100-134",type:"section"},
      "sec-300s": {x:395,y:215, label:"Sections 300-334",type:"section"},
    }),
    edges: oval4Edges("Gate A (North)","Gate D (East)","Gate B (South)","Gate C (West)",[
      ["concourse-n","food-ne",1.5],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","sec-100s",1.5],["concourse-e","sec-300s",1.5],
    ]),
    crowd:{"Gate A (North)":"medium","Gate D (East)":"high","food-ne":"medium"},
  },

  "BC Place": {
    name:"BC Place", city:"Vancouver, BC", country:"Canada", capacity:"54,500", shape:"oval",
    nodes: oval4(["Gate A (North)","Gate C (East)","Gate E (South)","Gate G (West)"], {
      "food-ne":  {x:445,y:115, label:"Pacific Eats NE",type:"food"},
      "food-sw":  {x:155,y:375, label:"Granville Bites",type:"food"},
      "rest-n":   {x:300,y:130, label:"Restrooms N",    type:"restroom"},
      "rest-s":   {x:300,y:370, label:"Restrooms S",    type:"restroom"},
      "medical":  {x:90, y:305, label:"First Aid",      type:"medical"},
      "merch":    {x:485,y:365, label:"BC Lions Shop",  type:"merch"},
      "access":   {x:110,y:160, label:"ADA Hub",        type:"access"},
      "sec-200s": {x:205,y:215, label:"Sections 200s",  type:"section"},
      "sec-500s": {x:395,y:215, label:"Sections 500s",  type:"section"},
    }),
    edges: oval4Edges("Gate A (North)","Gate C (East)","Gate E (South)","Gate G (West)",[
      ["concourse-n","food-ne",1.5],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","sec-200s",1.5],["concourse-e","sec-500s",1.5],
    ]),
    crowd:{"Gate A (North)":"medium","Gate C (East)":"medium","food-ne":"low"},
  },

  "Estadio Azteca": {
    name:"Estadio Azteca", city:"Mexico City, Mexico", country:"Mexico", capacity:"87,523", shape:"oval",
    nodes: oval4(["Puerta 1 (Norte)","Puerta 6 (Este)","Puerta 14 (Sur)","Puerta 20 (Oeste)"], {
      "food-ne":   {x:445,y:115, label:"Taquería NE",    type:"food"},
      "food-sw":   {x:155,y:375, label:"Taquería SO",    type:"food"},
      "rest-n":    {x:300,y:130, label:"Sanitarios N",   type:"restroom"},
      "rest-s":    {x:300,y:370, label:"Sanitarios S",   type:"restroom"},
      "medical":   {x:90, y:305, label:"Médicos",        type:"medical"},
      "merch":     {x:485,y:365, label:"Tienda Oficial", type:"merch"},
      "access":    {x:110,y:160, label:"Acceso Especial",type:"access"},
      "grad-inf":  {x:205,y:215, label:"Gradería Inferior",type:"section"},
      "grad-sup":  {x:395,y:215, label:"Gradería Superior",type:"section"},
    }),
    edges: oval4Edges("Puerta 1 (Norte)","Puerta 6 (Este)","Puerta 14 (Sur)","Puerta 20 (Oeste)",[
      ["concourse-n","food-ne",1.5],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","grad-inf",1.5],["concourse-e","grad-sup",1.5],
    ]),
    crowd:{"Puerta 1 (Norte)":"high","Puerta 6 (Este)":"high","food-ne":"high","concourse-n":"high"},
  },

  "Estadio BBVA Bancomer": {
    name:"Estadio BBVA", city:"Monterrey, Mexico", country:"Mexico", capacity:"53,460", shape:"oval",
    nodes: oval4(["Acceso Norte","Acceso Este","Acceso Sur","Acceso Oeste"], {
      "food-ne":  {x:445,y:115, label:"Zona Gastro NE", type:"food"},
      "food-sw":  {x:155,y:375, label:"Zona Gastro SO", type:"food"},
      "rest-n":   {x:300,y:130, label:"Sanitarios N",   type:"restroom"},
      "rest-s":   {x:300,y:370, label:"Sanitarios S",   type:"restroom"},
      "medical":  {x:90, y:305, label:"Médicos",        type:"medical"},
      "merch":    {x:485,y:365, label:"Tienda Rayados", type:"merch"},
      "access":   {x:110,y:160, label:"Acceso Especial",type:"access"},
      "sec-norte":{x:205,y:215, label:"Tribuna Norte",  type:"section"},
      "sec-sur":  {x:395,y:215, label:"Tribuna Sur",    type:"section"},
    }),
    edges: oval4Edges("Acceso Norte","Acceso Este","Acceso Sur","Acceso Oeste",[
      ["concourse-n","food-ne",1.5],["concourse-e","food-ne",1],["concourse-e","merch",1.5],
      ["concourse-w","food-sw",1.5],["concourse-s","food-sw",1],
      ["concourse-n","rest-n",1],["concourse-s","rest-s",1],
      ["concourse-w","medical",1],["concourse-w","access",1],
      ["concourse-n","sec-norte",1.5],["concourse-e","sec-sur",1.5],
    ]),
    crowd:{"Acceso Norte":"high","Acceso Este":"medium","food-ne":"medium"},
  },
};

export const STADIUM_NAMES = Object.keys(STADIUMS);
