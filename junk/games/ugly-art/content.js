// One line per prompt: the real title | four fake titles the house can use when players are few.
// All lowercase (the fridge only owns lowercase magnets, and it hides which one is real), 40 characters or less.
const RAW = `
a horse at a job interview | a donkey selling insurance | the new boss has hooves | dad in his good tie | a pony in court
the moon but embarrassed | a cookie that knows too much | the sun after bad news | an egg with a crush | a shy pancake
a snake wearing pants | a belt with feelings | the longest sock | one leg, no plan | a garden hose at a wedding
a ghost doing laundry | a sheet meets its family | towels, haunted | the dryer ate a man | spooky bath day
a duck with a secret | a goose at the bank | bread is involved | a spy at the pond | a bird that owes money
a potato on vacation | a rock with luggage | grandpa at the beach | sunburn, a portrait | a lost bean bag
a shark at the dentist | too many teeth | the brave little dentist | fish smile day | a shark gets good news
a cow learning to skateboard | milk in motion | the fastest table | a cow on a tray | beef, but cool
two spoons in love | a pair of odd lamps | soup for two | twins at a window | a fork walks in
a cactus asking for a hug | a pickle with a bad idea | the pointy friend | a green man waves | please do not touch gary
an octopus late for work | eight shoes, no time | a squid with a briefcase | spaghetti in a hurry | a wet businessman
a snail winning a race | a slow parade | a cinnamon roll escapes | the crowd goes mild | a shell with a dream
a banana in a sleeping bag | a taco gone wrong | a canoe with a face | fruit camping | the moon in a sock
a cloud with a haircut | a sheep at the salon | steam, but handsome | a fluffy uncle | weather gets a makeover
a dog driving a bus | the bus driver is so fluffy | a furry road trip | next stop, squirrel | who gave him keys
a cat stuck in a sweater | a hairy sock | wool with eyes | someone's worst gift | a scarf that bites
a tiny king on a big chair | a chess piece takes a break | the baby has a crown | lost in the furniture | ruler of one couch
a robot eating spaghetti | a toaster with long hair | wires for dinner | the machine is a messy eater | a vacuum's lunch
the last slice of pizza | a triangle waits | a warm roof | a very flat mountain | everyone is being polite
a fish on a leash | walking the salmon | a kite with gills | the worst dog | a man loses a bet
a grandma lifting a car | someone parked on her roses | strong knitting arms | a car hat | cookies give you power
an egg afraid of heights | breakfast on a ledge | do not look down, greg | a round man on a wall | a scrambled plan
a tree walking home | the forest closes at five | broccoli with legs | a leaf blower's enemy | wood, but tired
a pigeon in charge | the bread meeting | a bird with a tiny desk | mayor of the sidewalk | crumbs will be paid
a wizard stuck in a door | the hat was too tall | magic has limits | a cone problem | a beard comes to visit
a sock looking for its twin | half a pair, fully sad | the dryer took my brother | a lonely tube | a foot's old friend
a bear in a tiny car | the clown has fur | a snug commute | honey, i am driving | wrong size rental
a sandwich too tall to eat | lunch tower | a leaning stack of regret | bread skyscraper | a hat for a giant
the sun wearing sunglasses | too bright for himself | a cool orange | an angry flower | a lion on vacation
a chicken crossing its arms | the hen has had enough | no eggs today | a feathery bouncer | an unimpressed pillow
a whale in a bathtub | the plumber quits | a big guest | bubbles and regret | someone left the tap on
a vampire eating salad | fangs for the lettuce | count crouton | a man in a cape and a leaf | trying to be good
a monkey fixing a sink | the cheap plumber | bananas in the pipes | a wet uncle | he said he had tools
a penguin in the desert | he took a wrong turn | a waiter with no tables | hot feet | a lost little suit
a knight afraid of a mouse | the squeak of doom | bravery not included | a can of ham panics | the castle needs a cat
a baby running a meeting | nap time is at three | the boss drools | tiny chair, big plans | who approved this
a mermaid on an escalator | a fish going up | the mall is wet | no legs, no problem | half off everything
a frog in a tuxedo | the lily pad gala | green waiter | a rich lizard | a pickle's wedding
a broken robot at a party | dancing with sparks | he was unplugged | the punch bowl is oil | beep boop, no friends
a cheese running away | a wedge in a hurry | the mouse is close | a doorstop is free | roof on the loose
a pirate afraid of water | the ship is in the garden | a bath time standoff | one boot at a time | land is fine, thanks
a camel with three humps | a bumpy horse | someone hid pillows | the long way to sit | a hill gets up
an elephant hiding badly | the curtain has a nose | nobody look behind the lamp | a big gray secret | i see your ears
a fork in the road | the literal map | lunch blocks traffic | a giant dropped this | directions from grandpa
a snowman at the beach | a puddle's last photo | three scoops, melting | he was warned | carrot in the sand
a pig on a trampoline | bacon in orbit | up, up, oink | a pink ball problem | the mud can wait
an alien ordering coffee | large, no gravity | the green barista | three eyes, zero sleep | he paid in moon dust
a lamp that is scared of the dark | keep me on, please | a nervous mushroom | the light has issues | a hat with a cord
a couch eating a person | the cushions are hungry | dad's nap goes wrong | lost remote, found carl | soft monster
a dragon blowing out candles | the cake is gone | too much birthday | a hot wish | a lizard ruins a party
a bee with a briefcase | taxes, but striped | a busy little guy | the buzz about work | honey accountant
a worm on a first date | he dressed up, sort of | noodle meets noodle | dinner in the dirt | a string gets lucky
a very long dog | a sausage with goals | the bridge barks | a dog in two rooms | who stretched him
a statue sneezing | history has a cold | rock slide | bless you, sir | the museum is sticky
a tooth going to school | a square ghost with books | the wise molar | backpack on a marshmallow | gum class
a toaster having a bad day | burnt out | a box with two tongues | the crumbs are personal | bread will not come up
a giraffe in an elevator | which floor, neck | a tall problem | someone cut a hole | the ladder is alive
a carrot with a mustache | the orange detective | a fancy cone | grandpa carrot | who dressed the snack
a crab giving a haircut | snip snip, sorry | the beach barber | two scissors and a dream | a little off the shell
a mummy out of toilet paper | an awkward unwrapping | he used himself | the pyramid is out | a roll with a problem
a volcano with hiccups | the hill says excuse me | hot soup, big pot | a mountain ate chili | the top of the hill burps
a squirrel robbing a bank | give me the nuts | a tiny mask | the acorn job | he had a plan and a bag
a clock running late | time has little legs | a round man panics | five minutes behind itself | an alarm goes jogging
a hot dog walking a dog | which one is lunch | bun day out | a sausage and his son | man's best relish
an umbrella afraid of rain | a jellyfish indoors | the drip is personal | a shy mushroom | it was fine in the shop
a bus full of sheep | the wool express | a cloud gets a ticket | the driver fell asleep | please count exact change
a goat eating homework | the teacher will never believe it | a beard full of math | he likes long division | paper is a snack
a bride and a groom and a goose | the best man honks | someone's plus one | cake is not safe | white dress, white bird
a monster under a tiny bed | the feet stick out | rent is too high | it is hiding from the kid | big guest, small room
a pineapple in the shower | the wet haircut | a spiky roommate | fruit sings in the morning | hair like a palm tree
a fish riding a bicycle | who needs legs | the wheels are wet | tuna de france | late for the ocean
a hamster lifting weights | the wheel was not enough | cheeks of steel | leg day for a lemon | a buff potato
a cowboy on a tiny horse | the pony regrets this | boots on the ground | a big hat, small ride | giddy up, gently
a pancake crying | syrup or tears | the flat one is sad | breakfast heard the news | a puddle with a face
a unicorn stuck in a wall | nobody measured the horn | a coat hook with legs | the sticker went wrong | horse meets drywall
a spider knitting a scarf | eight needles, one cold neck | the web is for sale | grandma has more legs now | a cozy trap
a flamingo on two legs | something feels off | pink and confused | he finally sat down | a bird forgets the rules
a boat in a bathtub in a boat | how deep does it go | the captain is clean | water inside, water outside | a wet sandwich
a scarecrow with a crow friend | the worst employee | they eat lunch together | straw man, soft heart | hat for rent
a burger wearing a hat | bun on bun | a sheriff with pickles | the fancy sandwich | lunch is dressed up
an astronaut who forgot his keys | locked out of the moon | check the other pocket | space is so quiet now | one small oops
a lion getting a bubble bath | the king is squeaky | mane and suds | a cloud ate a cat | rubber duck, be brave
a mouse with a huge sandwich | he told no one | cheese on rye, forever | the moving lunch | a small guy, a big day
a garden gnome on strike | no more standing | the lawn has demands | a tiny sign, a big beard | he wants a chair
a noodle doing yoga | the wiggly pose | a snake finds peace | soup before breakfast | bend it like pasta
a jellyfish at a disco | the lamp can dance | wobble night | wet curtains have fun | the floor is electric
a hippo in ballet shoes | the stage is worried | big twirl energy | gray swan | the front row moved back
a zombie at the gym | arm day fell off | he skipped leg century | slow cardio | brains and gains
a toilet in the woods | a throne for bears | camping deluxe | the last chair | nature called, twice
a llama taking a selfie | hold the neck higher | a camel's profile picture | spit, then smile | fluffy and online
a beaver building a chair | a log with a job | some assembly required | teeth are tools | the river has furniture now
a chef chased by a lobster | dinner is winning | the red one is fast | soup is cancelled | he should have made salad
a rocket made of cardboard | tape is holding this together | to the moon, by friday | the box has a plan | mom needs that box back
a bat hanging the wrong way up | everyone else is upside down | the new guy | he gets dizzy | a small umbrella, standing
a turtle with a jet pack | the hare is nervous | too fast, too shell | slow no more | a flying soup bowl
a bowl of soup with a person in it | the spa is weird | waiter, there is a guy | noodles and nathan | hot tub for one
a door that leads to a smaller door | the hallway is shy | nesting house | knock, knock, knock | the mouse lives in there
a sheep counting people | it cannot sleep | one guy, two guys | the fence is busy | a pillow does math
a fried egg skydiving | sunny side down | breakfast from above | a daisy falls | who ordered air mail
a ladder with nowhere to go | the hopeful fence | up, i guess | a skinny window | railroad to the sky
a cat pretending to be a loaf | bread with ears | do not slice him | the bakery is suspicious | fresh and judging you
a dinosaur trying to tie a shoe | arms too short, day too long | the velcro was sold out | big feet, tiny hope | a lizard at the bowling alley
a dog who is a detective | the case of the missing ham | he sniffs, he knows | a hat on a hound | it was the cat, probably
a mailman and one hundred dogs | the worst route | special delivery, bite size | he brought no treats | everybody hates tuesday
a teapot having a tantrum | short, stout and furious | steam from the ears | the spout is out | grandma's angry elephant
a raccoon at a fancy dinner | the trash is well cooked | mask required | he brought his own can | which fork is for garbage
a flower with a bad cold | achoo, said the daisy | petals everywhere | allergic to itself | the bee stays home
a man wrestling a mattress | bedtime fights back | moving day, round three | the giant marshmallow wins | stairs were a mistake
a fly at a restaurant | table for one, in the soup | the soup has a guest | tiny menu | a raisin with wings
a swan that is really a duck | neck by mail order | he saw it on the internet | fake it on the lake | a goose in a wig
a pencil afraid of an eraser | the pointy one is nervous | a mistake is coming | the pink bully | school supplies drama
a wolf in a bad sheep costume | the wool is crooked | a dog lost a bet | nobody say anything | very hairy lamb
a kangaroo with too much stuff | the pocket is full | where is the baby | a purse that jumps | garage sale on legs
a tomato at a pillow fight | this ends in sauce | the soft war | wrong party for a fruit | feathers and ketchup
a cloud raining on one guy | it is personal | the weather hates kevin | a very small storm | bring back his umbrella
a parrot reading the news | repeat after me | the anchor has wings | good evening, crackers | feathers at five
a bat, ball, and one regret | that was our window | the neighbor is home | run, everybody | summer in one sound
a balloon meeting a cactus | the bravest first date | please do not hug | this will be quick | a round guy, a sharp guy
a mountain wearing a scarf | the peak gets chilly | a cold triangle | grandma knits big | snow is not enough
a crocodile with a toothbrush | this takes all morning | minty swamp | a log with good habits | the dentist said twice a day
a rabbit pulling out a magician | the hat works both ways | ears on stage | a man is in the hat | ta da, i guess
a giant foot stuck in a house | wrong size slipper | the roof needs a sock | knock before you step | toes in the kitchen
a moth in love with a lamp | she is so bright | a one sided romance | it burns, but nicely | a butterfly makes a mistake
a stick man lifting a stick dog | two lines, one friendship | up you go, line | the easiest drawing here | no muscles, much love
a cup of tea with a storm in it | tiny lightning, one sugar | the weather is served | a ship in my drink | drama at four o'clock
an owl that cannot stay awake | the night shift is hard | who? not me | a sleepy pinecone | coffee for the bird
a sunflower taller than a house | the roof is jealous | somebody overwatered | a yellow satellite dish | the bees need a ladder
a seal balancing a piano | he started with a ball | music, briefly | do not clap yet | a slug with a big talent
a superhero with a wet cape | save the towel | washed by mistake | up, up and drip | he forgot to check the weather
a bagel with a donut disguise | the sprinkles are fake | undercover breakfast | nobody trusts the hole | sweet on the outside
a blanket fort with an army | the couch has fallen | no grownups past here | pillows, ready | a tent takes itself seriously
an ant carrying a house | he said he lifts | moving day for a bug | the picnic got serious | the roof has legs
a skeleton drinking juice | it goes right through him | the floor is thirsty now | healthy bones | a coat rack at breakfast
a deer caught in a spotlight | the musical has started | he only came for the lawn | jazz hooves | sing, you fool, sing
a violin played by a bug | tiny fingers, big feelings | the cricket has a recital | the bow is an eyelash | buzz in g minor
a submarine in a swimming pool | the lifeguard has questions | no diving, he said | overdressed for the shallow end | a whale made of soup cans
a zebra with one stripe left | it washed off | a horse with a belt | the stripes are on sale | almost a donkey
a phone with legs, running away | low battery, high speed | it saw your search history | the call is coming from outside | a rectangle is free
a hedgehog popping bubbles | party pooper, tiny | he cannot help it | the pointy guest | bath time ends early
a dolphin stuck in traffic | the ocean is that way | honk means hello | he should have swum | a wet commute
a fire truck chasing a candle | they take no chances | the birthday is over | a small emergency | whee, said the wick
a pair of glasses reading a book | the nose is on break | nobody is behind them | finally, a good chapter | the invisible librarian
a goldfish with a pet human | the bowl got bigger | fetch, kevin | he feeds it flakes | who is watching who
a cake with a door | someone lives in dessert | the frosting has a mailbox | knock before eating | tiny rent, big sprinkles
a sloth winning at tag | nobody saw it coming | everyone fell asleep | you are it, eventually | the slowest high five
a turkey dressed as a pumpkin | nice try, thanksgiving | the feathers are showing | an orange with a neck | please carve the other guy
a bridge that is tired | someone lie on it instead | the river gives a back rub | it sags a little | cars, please go around
a ghost afraid of a vacuum | do not plug it in | the sheet gets sucked | boo, said the machine | haunted house, very clean
a shoe full of bees | the left foot is loud | do not put that on | honey in the heel | a spicy sneaker
a king whose crown is too big | the hoop has a man in it | the ruler cannot see | a neck brace of gold | the prince will grow into it
a kite flying a kid | the string goes both ways | wind day at school | hold on, timmy | the sky has a pet
a magnet with too many friends | everyone is clingy | spoons love him | he cannot leave the kitchen | the popular horseshoe
a dog and a cat sharing a bathrobe | two heads, one belt | the spa was half full | soft enemies | a very odd grandpa
a bean who thinks he is a boxer | the fight of the can | small gloves, big gas | round one, chili | a kidney with an attitude
a museum guard asleep on the art | that chair was a sculpture | do not touch the man | he is the exhibit now | modern snoring
a chicken laying a cube | that one hurt | a square omelet | she looks surprised | dice, fresh daily
a haunted sandwich | the ham is not at rest | boo, with mustard | lunch looked back | the bread moves at night
an iceberg on a date with a boat | a big ice cube flirts | cold hands, big heart | she says she has changed | ice to meet you
a tiny umbrella in a big storm | the drink lost its hat | good luck, sir | it was a toothpick once | hope is small and pink
the inside of a dog's dream | squirrels, slower this time | everything is ham | the mailman says sorry | a couch he is allowed on
what the fridge does at night | the light is a party | the eggs are awake | pickles tell stories | cold, dark and dancing
the world's worst parking | the car is on the roof | both spots and a tree | he just ran in for milk | three wheels on the grass
nobody at a birthday party | the balloons came | cake for one, please | wrong day, dave | the clown is also sad
monday, if it were a person | a tall gray cough | he brings a stapler | coffee will not help him | the guy who says we need to talk
the smell of old cheese | a wavy green ghost | the fridge has a villain | somebody open a window | a triangle with powers
the sound of a sneeze | a wet explosion | a cloud with teeth | the front row knew | a star made of spit
a nap so good it won a medal | gold in the couch olympics | the champ is drooling | first place, face down | do not wake the winner
a hiccup leaving the body | goodbye, little frog | the chest has a door | a bubble with a suitcase | it was here since lunch
the feeling of stepping on a toy | the tiny brick wins | a foot sees stars | midnight, one scream | pain, in four colors
`;

export const PROMPTS = RAW.trim().split('\n').map((line) => {
  const [title, ...house] = line.split('|').map((s) => s.trim());
  return { title, house };
});

/** Shown on the TV while everyone draws. */
export const TIPS = [
  'Stick people are a style. Say it with confidence.',
  'Writing words on it is allowed. It is also cheating a little.',
  'If it has two eyes, people will forgive the rest.',
  'You want them to guess it. You do not want them to frame it.',
  'Hands are hard. Put everything in pockets.',
  'When in doubt, add an arrow.',
  'The fridge has seen worse. The fridge has seen last year.',
  'White is an eraser. Regret is free.',
  'Horses have four legs. Count them at the end.',
  'Undo is not weakness. Undo is most of art.',
];
/** What the TV calls an empty page. */
export const BLANK = ['A bold statement.', 'Brave. Empty, but brave.', 'It says so much by saying nothing.', 'The artist was busy. Or a genius.', 'White on white. Very expensive.'];
