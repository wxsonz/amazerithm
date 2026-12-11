/* catalog/catalog_steps.ts: how each method works, broken into the steps
   it sets up with and the steps it repeats, one table row per card
   (FLOW-4). Each line says when it is the one being done: `on` is a tag
   that core/trace gives for a moment of the show, or "" for a line that is
   always true and never lit. The words say what the method here really
   does. */

import type { t_card_step } from "#shared";

type t_rows = readonly (readonly [on: string, words: string])[];

const ROUTE_BACK = "The exit is reached. Follow the remembered steps back"
	+ " to the entry: that is the route, and the ball walks it.";
const ARRIVED = "On the exit.";
const MEND = "Round the 42 a cell can be left cut off. A last pass opens"
	+ " one wall for each such pocket.";

const STEPS: Readonly<Record<string, t_rows>> =
{
	"map.backtracker":
	[
		["setup", "Stand on the entry and mark it visited."],
		["open", "Pick at random a neighbour not visited yet. Open the wall"
			+ " to it, step in, mark it."],
		["move", "No such neighbour: step back the way you came."],
		["done", "Back at the entry with nothing left to try: every cell"
			+ " has been visited."],
	],
	"map.prim":
	[
		["setup", "The entry alone is the maze. Its walls go on a list: the"
			+ " rim."],
		["open", "Take a random wall off the rim. The cell behind it is not"
			+ " in the maze yet: open the wall, and put that cell's walls on"
			+ " the rim."],
		["", "A wall with the maze on both sides is thrown away unopened."],
		["done", "The rim is empty: every cell is in the maze."],
	],
	"map.kruskal":
	[
		["setup", "Every cell is a group of its own. List every wall and"
			+ " shuffle the list."],
		["open", "Take the next wall. Its two cells are in different groups:"
			+ " open it, and the two groups become one."],
		["", "Two cells of the same group: the wall stays, or there would"
			+ " be a loop."],
		["done", "One group is left: every cell can reach every other."],
	],
	"map.hunt":
	[
		["setup", "Stand on the entry and mark it visited."],
		["near", "Walk: open the wall to a random neighbour not visited yet"
			+ " and step in."],
		["jump", "Stuck. Hunt: scan the rows for the first unvisited cell"
			+ " that touches a visited one, open the wall between them, and"
			+ " walk on from there."],
		["done", "The hunt finds nothing: every cell has been visited."],
	],
	"map.growing":
	[
		["setup", "Put the entry on a list."],
		["open", "Toss a coin: take the newest cell of the list, or any"
			+ " cell of it. Open the wall to a random neighbour not visited"
			+ " yet and add that neighbour to the list."],
		["", "A cell with no such neighbour left comes off the list."],
		["done", "The list is empty: every cell has been visited."],
	],
	"map.wilson":
	[
		["setup", "The entry alone is the maze."],
		["move", "From a cell outside the maze, walk at random. Each cell"
			+ " remembers the way it was last left by, so a walk that"
			+ " crosses itself forgets the loop."],
		["open", "The walk has touched the maze. Go from its start along"
			+ " the remembered ways and open those walls: the path is now"
			+ " part of the maze."],
		["done", "No cell is left outside the maze."],
	],
	"map.aldous":
	[
		["setup", "Stand on the entry and mark it visited."],
		["open", "Step to a random neighbour. Never been there: open the"
			+ " wall just crossed, and mark the cell."],
		["move", "Been there already: nothing opens. Keep walking."],
		["done", "The last cell has been stepped on."],
	],
	"map.eller":
	[
		["setup", "Work one row at a time, from the top. Every cell of a row"
			+ " belongs to a set of cells already joined."],
		["east", "Along the row: two neighbours in different sets are"
			+ " joined by a coin toss. Their sets become one."],
		["south", "Every set opens at least one wall down into the next"
			+ " row. A cell below that got no opening starts a new set."],
		["mend", MEND],
		["done", "On the last row every two neighbours in different sets"
			+ " are joined."],
	],
	"map.sidewinder":
	[
		["setup", "Go through the cells row by row, keeping a run of cells"
			+ " joined so far. The top row is one corridor."],
		["east", "A coin toss says go on: open the wall to the east. The"
			+ " cell joins the run."],
		["north", "The coin says stop: one random cell of the run opens its"
			+ " wall to the north, and a new run starts."],
		["mend", MEND],
		["done", "Every cell was in a run, and every run has one way"
			+ " north."],
	],
	"map.binary":
	[
		["setup", "Go through the cells one by one, row by row."],
		["open", "At each cell open one wall: north or east, by a coin"
			+ " toss. At an edge only one of the two can be opened."],
		["mend", MEND],
		["done", "Every cell has a way north or east, so the top row and"
			+ " the east column are straight corridors."],
	],
	"map.division":
	[
		["setup", "Start with one open hall: no inner wall at all."],
		["build", "Cut an area in two with a wall, leaving one gap in it."],
		["", "Then do the same inside each half, and in their halves, until"
			+ " an area is too narrow to cut."],
		["mend", MEND],
		["done", "Every area is one cell wide."],
	],
	"bot.breadth":
	[
		["setup", "Put the entry in a queue."],
		["look", "Take the oldest cell out of the queue. For each open way"
			+ " to a cell not seen yet: remember where you came from, and"
			+ " put that cell in the queue."],
		["route", ROUTE_BACK],
		["done", ARRIVED],
	],
	"bot.both":
	[
		["setup", "Two searches start: one on the entry, one on the exit."],
		["look", "They take turns. Each looks one cell further out from its"
			+ " own end, remembering where it came from."],
		["route", "One search reached a cell the other has seen. The two"
			+ " halves, joined there, are the route."],
		["done", ARRIVED],
	],
	"bot.flood":
	[
		["setup", "Write 0 on the exit."],
		["look", "Number the cells outwards from the exit: each gets one"
			+ " more than the neighbour it was reached from."],
		["route", "Every cell now knows its distance. From the entry,"
			+ " always step to a neighbour with a smaller number."],
		["done", ARRIVED],
	],
	"bot.dijkstra":
	[
		["setup", "The entry costs 0. Put it in a list kept cheapest"
			+ " first."],
		["look", "Take the cheapest cell. For each open way: if getting"
			+ " there through this cell is cheaper than what is written"
			+ " there, write the new cost and where you came from."],
		["", "Every step costs 1 in this maze, so the order is the same as"
			+ " breadth-first. It pays off when steps have different"
			+ " costs."],
		["route", ROUTE_BACK],
		["done", ARRIVED],
	],
	"bot.astar":
	[
		["setup", "The entry goes in a list kept in order of a score: steps"
			+ " taken so far plus the straight-line steps still to go."],
		["look", "Take the cell with the lowest score. For each open way,"
			+ " write the neighbour's score and where you came from."],
		["", "The straight-line guess never says too much, so the first"
			+ " route found is a shortest one."],
		["route", ROUTE_BACK],
		["done", ARRIVED],
	],
	"bot.greedy":
	[
		["setup", "The entry goes in a list kept in order of the"
			+ " straight-line steps to the exit."],
		["look", "Take the cell that looks nearest to the exit, however"
			+ " far it was to get there. Put its unseen neighbours in the"
			+ " list."],
		["route", "The exit is reached. Follow the remembered steps back:"
			+ " a route, but nobody checked for a shorter one."],
		["done", ARRIVED],
	],
	"bot.depth":
	[
		["setup", "Stand on the entry and keep a trail of where you go."],
		["near", "Step through the first open way that leads to a cell not"
			+ " seen yet. Add it to the trail."],
		["jump", "Nothing new from here: step back along the trail to the"
			+ " last cell that still has an unseen way, and go on from"
			+ " there."],
		["route", "The exit is reached. The trail is the route: the first"
			+ " one found, often not the shortest."],
		["done", ARRIVED],
	],
	"bot.tremaux":
	[
		["setup", "Walk the maze yourself, marking every passage you"
			+ " enter."],
		["new", "A passage with no mark: take one at random, and mark it."],
		["again", "Every way from here is marked: walk back along your own"
			+ " marks to the last place with an unmarked passage."],
		["done", "On the exit. The route is the walk with every detour cut"
			+ " out."],
		["lost", "Back at the entry with every passage marked: there is no"
			+ " way."],
	],
	"bot.hand_left":
	[
		["setup", "Put your left hand on the wall and never take it off."
			+ " At every cell, try in this order:"],
		["left", "turn left;"],
		["straight", "else go straight on;"],
		["right", "else turn right;"],
		["back", "else turn round."],
		["done", "On the exit. The route is the walk with every detour cut"
			+ " out."],
		["lost", "Back where it began, facing the same way: the wall it"
			+ " follows never touches the exit."],
	],
	"bot.hand_right":
	[
		["setup", "Put your right hand on the wall and never take it off."
			+ " At every cell, try in this order:"],
		["right", "turn right;"],
		["straight", "else go straight on;"],
		["left", "else turn left;"],
		["back", "else turn round."],
		["done", "On the exit. The route is the walk with every detour cut"
			+ " out."],
		["lost", "Back where it began, facing the same way: the wall it"
			+ " follows never touches the exit."],
	],
	"bot.fill":
	[
		["setup", "Look at the whole maze from above."],
		["look", "Find a dead end: a cell with one way out that is neither"
			+ " the entry nor the exit. Fill it in. If that makes its"
			+ " neighbour a dead end, fill that too."],
		["route", "No dead end is left. What was not filled is the way"
			+ " from the entry to the exit."],
		["done", ARRIVED],
	],
	"bot.mouse":
	[
		["setup", "Stand on the entry. Remember nothing."],
		["look", "Pick any open way at random and take it, even the one"
			+ " you just came by."],
		["done", "On the exit, by luck. The route is the walk with every"
			+ " detour cut out."],
		["lost", "Out of steps: it gave up before it found the exit."],
	],
	"chip.42":
	[
		["", "Before the map is drawn, the cells that spell 42 are closed"
			+ " on all four sides."],
		["", "The map method takes those cells as not being there and draws"
			+ " round them."],
		["", "A maze under 9 cells wide or 7 high has no room for it: the"
			+ " subject says to leave it out and say so."],
	],
	"chip.braid":
	[
		["", "Wait until the map is drawn."],
		["open", "Go to a dead end (a cell closed on three sides) and open"
			+ " one more of its walls, unless that would make an open area"
			+ " of 3 x 3."],
		["done", "Every dead end that could be opened is on a loop now."],
	],
	"chip.holes":
	[
		["", "Wait until the map is drawn."],
		["open", "Pick a wall at random and take it down, unless that"
			+ " would make an open area of 3 x 3."],
		["done", "A handful of walls are gone: there are loops, and the"
			+ " dead ends are still there."],
	],
};

/* The steps of a card; none for a card the table does not know. */
export function catalog_steps(card_id: string): t_card_step[]
{
	return (STEPS[card_id] ?? []).map(([on, words]) => ({ on, words }));
}
