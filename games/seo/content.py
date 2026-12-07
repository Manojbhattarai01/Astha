# Text for every game's admin fields on boardgamess.com.
# Run: python3 games/seo/build.py  -> games/seo/index.html (copy-friendly page)
G = []
def add(name, slug, cat, short, title, desc, about):
    G.append(dict(name=name, slug=slug, cat=cat, short=short, title=title, desc=desc, about=about.strip()))

add("Yatzy Duel", "yahtzee", "Dice, Strategy",
"Roll five dice up to three times and fill 13 scoring boxes. Beat the bot or a friend in this classic dice duel.",
"Yatzy Duel — Free Dice Game vs Bot or 2 Players",
"Play Yatzy online free: roll five dice, chase straights, full houses and five of a kind. Play the bot or a friend on one device. No download.",
"""
<p><strong>Yatzy Duel</strong> is a classic dice game of luck and smart choices. Each turn you roll five dice up to three times, keep the ones you like, and write your result into one of 13 scoring boxes. After 13 rounds the player with the higher total wins.</p>
<h3>How to play</h3>
<ul>
<li>Tap <strong>Roll</strong> to throw all five dice.</li>
<li>Tap (or drag) dice to keep them, then roll the rest. You get up to three rolls per turn.</li>
<li>Choose a scoring box for your final dice. Every box can be used only once, so sometimes you must take a zero.</li>
</ul>
<h3>Scoring</h3>
<ul>
<li><strong>Ones to Sixes:</strong> add up the dice showing that number. Score 63 or more in this section for a +35 bonus.</li>
<li><strong>Three / Four of a kind:</strong> sum of all five dice.</li>
<li><strong>House</strong> (three of one number + two of another): 25 points.</li>
<li><strong>Small straight</strong> (four in a row): 30. <strong>Large straight</strong> (five in a row): 40.</li>
<li><strong>Yatzy</strong> (five of a kind): 50. <strong>Chance:</strong> sum of all dice — your safety net.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Chase the upper bonus early: three of each number (e.g. three 5s = 15) adds up to exactly 63.</li>
<li>Keep pairs and triples on your first roll; straights are easier to finish than to start.</li>
<li>Save <em>Chance</em> for a bad turn, and dump a zero into Ones rather than ruining Yatzy or a straight.</li>
</ul>
<p>Play against the bot or pass the device to a friend — the board turns for each player. Free, no download, works on phone, tablet and computer.</p>
""")

add("Jackaroo", "jackaroo", "Strategy, Cards",
"Race your marbles around the board using playing cards. Team up with a bot partner and get all 8 marbles home first.",
"Jackaroo — Free Marble & Card Board Game Online",
"Play Jackaroo free online: a team race of marbles moved by playing cards. Team up with a bot, knock rivals back and bring every marble home.",
"""
<p><strong>Jackaroo</strong> (also spelled Jakaroo) is a popular team board game from the Middle East that mixes a marble race with a deck of cards. Instead of rolling dice, you move by playing cards — so planning beats luck. You play red at the bottom and team up with the yellow bot across the board against the blue and green bots.</p>
<h3>Goal</h3>
<p>Be the first team to move all 8 of your team's marbles from the start area around the track and into your home bases.</p>
<h3>How to play</h3>
<ul>
<li>Each round, every player is dealt cards. On your turn play one card and move a marble by its value.</li>
<li>An <strong>Ace</strong> or <strong>King</strong> brings a new marble out onto the track.</li>
<li>Special cards change the race: some let you move backwards, split a move between marbles, or swap places with another marble.</li>
<li>Land exactly on an opponent's marble to send it back to the start.</li>
<li>When your own marbles are all home, you help move your partner's marbles.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Keep an Ace or King in hand so you are never stuck with no marble on the board.</li>
<li>Count the distance to opponents' marbles before you move — and stay out of their reach.</li>
<li>Use backward moves near your start to reach home faster.</li>
</ul>
<p>Every deal is shuffled fairly and each bot has its own personality. Open <strong>Rules</strong> in the game for the full rulebook. Free to play in your browser on any device.</p>
""")

add("Four in a Row", "four-in-a-row", "Strategy, Classic",
"Drop discs into the grid and line up four — across, down or diagonal — before the computer or a friend does.",
"Four in a Row — Play Free Online vs Computer or Friend",
"Play Four in a Row free: drop red and yellow discs and connect four across, down or diagonally. Beat the computer or a friend. No download.",
"""
<p><strong>Four in a Row</strong> is a classic two-player strategy game played on an upright grid of 7 columns and 6 rows. Players take turns dropping discs into a column; each disc falls to the lowest empty space. The first player to line up four of their discs wins.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>vs Computer</strong> or <strong>2 Players</strong> on the same device.</li>
<li>Tap a column to drop your disc. Red and yellow take turns.</li>
<li>Connect four in a horizontal, vertical or diagonal line to win.</li>
<li>If the grid fills up with no line of four, the game is a draw.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li><strong>Take the centre column.</strong> It is part of more possible lines than any other column.</li>
<li>Always check whether your opponent can win on their next move — and block it.</li>
<li>Build <strong>double threats</strong>: two ways to win at once that cannot both be blocked.</li>
<li>Watch the square <em>above</em> a threat. Dropping a disc under your opponent's winning spot can hand them the game.</li>
</ul>
<p>Quick to learn and great for all ages — a single game takes only a couple of minutes. Free online, no sign-up, on phone, tablet or computer.</p>
""")

add("Tic Tac Toe", "tic-tac-toe", "Strategy, Kids",
"The classic X and O game. Get three in a row against an easy or hard computer, or play a friend.",
"Tic Tac Toe — Play Free Online vs Computer or Friend",
"Play Tic Tac Toe free online: get three X's or O's in a row. Choose an easy or unbeatable hard computer, or play a friend on one device.",
"""
<p><strong>Tic Tac Toe</strong> (also called Noughts and Crosses) is the simplest strategy game there is — and still fun. Two players take turns marking X and O on a 3×3 grid. The first to get three marks in a row wins.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>vs CPU (Easy)</strong>, <strong>vs CPU (Hard)</strong> or <strong>2 Players</strong>.</li>
<li>X goes first. Tap an empty square to place your mark.</li>
<li>Three in a row — across, down or diagonal — wins the round.</li>
<li>If all nine squares fill up without a line, it's a draw. The scoreboard keeps count of wins and draws.</li>
</ul>
<h3>Tips</h3>
<ul>
<li>Start in the <strong>centre</strong> or a <strong>corner</strong> — these squares belong to the most lines.</li>
<li>Always block your opponent's two-in-a-row first.</li>
<li>Try to create a <strong>fork</strong>: one move that makes two threats at once.</li>
<li>The Hard computer plays perfectly — a draw against it is a great result!</li>
</ul>
<p>Perfect for kids learning to think ahead and for a quick break. Free, instant and works on any device.</p>
""")

add("Reversi", "reversi", "Strategy, Classic",
"Outflank and flip your opponent's discs. Own the most squares when the board fills up to win.",
"Reversi — Play Free Online vs Computer",
"Play Reversi free online against the computer: place discs, outflank your rival and flip their pieces. Turn on hints to learn. No download.",
"""
<p><strong>Reversi</strong> is a classic strategy game for two players on an 8×8 board. Every move flips your opponent's discs to your colour, so the lead can change in a single turn. When the board is full, the player with the most discs wins.</p>
<h3>How to play</h3>
<ul>
<li>You play black against the computer (white). The game starts with four discs in the centre.</li>
<li>Place a disc so that one or more straight lines of white discs are trapped between your new disc and another black disc.</li>
<li>All trapped discs — across, down or diagonal — flip to black.</li>
<li>If you have no legal move, your turn is skipped. The game ends when neither player can move.</li>
<li>Switch on <strong>Hints</strong> to see every legal move.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li><strong>Corners are gold.</strong> A disc in a corner can never be flipped.</li>
<li>Avoid the squares right next to an empty corner — they often give the corner away.</li>
<li>Flipping many discs early is not always good. Fewer discs means fewer moves for your opponent.</li>
<li>Edges are strong, but only when they can't be outflanked.</li>
</ul>
<p>Easy to learn, hard to master. Play free in your browser on phone, tablet or desktop.</p>
""")

add("Memory Match", "memory-match", "Puzzle, Kids",
"Flip the cards and find every matching pair in as few moves as you can. Easy 4×4 or hard 6×6.",
"Memory Match — Free Card Matching Game Online",
"Play Memory Match free: flip cards, remember the pictures and find every pair in the fewest moves. Easy 4×4 or hard 6×6 board. Great for kids.",
"""
<p><strong>Memory Match</strong> (also known as Concentration or Pairs) is a classic brain game that trains your short-term memory. All cards start face down. Flip two at a time and try to find every matching pair.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>Easy (4×4)</strong> with 8 pairs or <strong>Hard (6×6)</strong> with 18 pairs.</li>
<li>Tap a card to turn it over, then tap a second card.</li>
<li>If the pictures match, the pair stays face up. If not, both cards turn back over — try to remember where they were!</li>
<li>Find all pairs to finish. Your moves and time are counted, and your best score is saved.</li>
</ul>
<h3>Tips</h3>
<ul>
<li>Work in a pattern, such as row by row, so it is easier to remember positions.</li>
<li>Say the picture names in your head — words are easier to remember than images.</li>
<li>When you flip a new card, think first: have you already seen its partner?</li>
</ul>
<p>A calm, fun game for kids and adults alike. Press <strong>Shuffle</strong> for a new board anytime. Free, no download, works on all devices.</p>
""")

add("Snakes & Ladders", "snakes-and-ladders", "Family, Dice",
"Roll the dice, climb the ladders and dodge the snakes. First to reach square 100 wins.",
"Snakes & Ladders — Play Free Online vs Computer",
"Play Snakes and Ladders free online: roll the dice, climb ladders, slide down snakes and race to 100. Play the computer or a friend. No download.",
"""
<p><strong>Snakes &amp; Ladders</strong> is a much-loved family board game that began in ancient India. Players race their tokens from square 1 to square 100. Ladders shoot you up the board, and snakes send you sliding back down.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>vs Computer</strong> or <strong>2 Players</strong>.</li>
<li>Tap <strong>Roll</strong> to throw the dice and move your token forward that many squares.</li>
<li>Land at the bottom of a <strong>ladder</strong> and you climb straight to the top.</li>
<li>Land on the head of a <strong>snake</strong> and you slide down to its tail.</li>
<li>The first player to reach square <strong>100</strong> wins.</li>
</ul>
<h3>Why it's fun</h3>
<ul>
<li>It is pure luck, so young children can beat grown-ups.</li>
<li>It helps kids practise counting and taking turns.</li>
<li>One big ladder or one long snake can change the whole race — it's never over until someone reaches 100!</li>
</ul>
<p>A quick, cheerful game for all ages. Free to play in your browser on phone, tablet or computer.</p>
""")

add("Sliding Puzzle", "sliding-puzzle", "Puzzle, Logic",
"Slide the numbered tiles back into order. Try 3×3, 4×4 or 5×5 in the fewest moves.",
"Sliding Puzzle — Free 15 Puzzle Game Online",
"Play the sliding tile puzzle free: put the numbers back in order on a 3×3, 4×4 or 5×5 board. Track your moves and time. No download needed.",
"""
<p>The <strong>Sliding Puzzle</strong> (also called the 15 Puzzle) is a classic brain teaser from the 1870s. Numbered tiles are mixed up in a frame with one empty space. Slide tiles into the gap until they are back in order.</p>
<h3>How to play</h3>
<ul>
<li>Pick a size: <strong>3×3</strong> (8 tiles), <strong>4×4</strong> (15 tiles) or <strong>5×5</strong> (24 tiles).</li>
<li>Tap any tile next to the empty space to slide it in.</li>
<li>Arrange the tiles from 1 in the top-left to the highest number, with the gap in the bottom-right corner.</li>
<li>Your moves and time are counted. Press <strong>Shuffle</strong> for a new puzzle.</li>
</ul>
<h3>Tips to solve it</h3>
<ul>
<li>Solve the <strong>top row first</strong>, then the second row. Never disturb rows you have finished.</li>
<li>When only two rows remain, solve them <strong>column by column</strong> from left to right.</li>
<li>To place the last two tiles of a row, move them into place together as a pair.</li>
<li>Start with 3×3 to learn the method, then try the bigger boards.</li>
</ul>
<p>Every shuffle is solvable. A great workout for planning and patience — free on any device.</p>
""")

add("Guess the Person", "guess-the-person", "Family, Deduction",
"Ask yes/no questions, flip down faces and find your opponent's secret person first.",
"Guess the Person — Free Face Guessing Game Online",
"Play Guess the Person free: ask yes-or-no questions about 24 faces and unmask the secret person first. Play the bot or a friend. Fun for kids.",
"""
<p><strong>Guess the Person</strong> is a fun deduction game for kids and grown-ups. Each player secretly picks one person from a board of 24 colourful characters. Take turns asking yes-or-no questions to narrow it down — the first to guess the other's secret person wins.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>Play vs Bot</strong> (Easy, Normal or Hard) or <strong>2 Players</strong> pass-and-play.</li>
<li>Pick your secret person, or tap <strong>Pick for me</strong>.</li>
<li>On your turn ask one question, such as “Does your person wear glasses?”</li>
<li>Faces that don't fit the answer are flipped down automatically.</li>
<li>When you think you know, tap <strong>Make a guess</strong>. Guess right to win — guess wrong and you lose!</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Ask questions that split the remaining faces roughly in <strong>half</strong>. That is the fastest way to find the answer.</li>
<li>Avoid very rare features early (“Is it the person with a red hat?”).</li>
<li>Only guess when one face is left — or when you are sure your opponent is about to win.</li>
</ul>
<p>Great for teaching children logical thinking. Free, no download, plays on any device.</p>
""")

add("Battleship", "battleship", "Strategy, Classic",
"Hide your fleet, call your shots and sink all five enemy ships before they sink yours.",
"Battleship — Free Sea Battle Game vs Computer or Friend",
"Play Battleship free online: place five ships, fire at the enemy grid and sink their fleet first. Easy, Normal or Hard computer, or 2 players.",
"""
<p><strong>Battleship</strong> (also known as Sea Battle) is a classic naval strategy and guessing game. Each player hides a fleet of five ships on a secret grid, then takes turns firing at the other's waters. Sink the whole enemy fleet to win.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>Play vs Computer</strong> (Easy, Normal, Hard) or <strong>2 Players</strong> pass-and-play.</li>
<li>Place your fleet: drag ships onto the grid, tap <strong>Rotate</strong> to turn them, or <strong>Shuffle</strong> for a random layout. Then press <strong>Ready</strong>.</li>
<li>Tap a square in <strong>Enemy waters</strong> to fire. A hit shows an explosion; a miss is a splash.</li>
<li>A ship sinks when every square of it is hit. First to sink all five ships wins.</li>
<li>Rule options: <strong>Classic</strong> (one shot per turn) or <strong>Hit = shoot again</strong>.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Search in a <strong>checkerboard pattern</strong> — every ship is at least two squares long, so you can skip half the grid.</li>
<li>After a hit, test the four squares around it, then follow the line.</li>
<li>Don't place all your ships along the edges — good opponents check there.</li>
</ul>
<p>Free to play in your browser on phone, tablet or computer.</p>
""")

add("Petdoku", "petdoku", "Puzzle, Logic",
"Seat one cute pet in every row, column and colour — with no pets touching. Daily puzzle and many levels.",
"Petdoku — Cute Pet Logic Puzzle, Free Daily Game",
"Play Petdoku free: place one pet per row, column and colour region without any pets touching. Daily puzzle, many levels, hints and undo.",
"""
<p><strong>Petdoku</strong> is a relaxing logic puzzle with adorable pets. Each board is split into coloured regions. Your job is to seat exactly one pet in every row, every column and every colour — while making sure no two pets touch, not even diagonally.</p>
<h3>How to play</h3>
<ul>
<li>Tap a square to place a pet. Tap again to mark it with an <strong>X</strong> (no pet here), and again to clear it.</li>
<li>Follow the three rules: <strong>1 pet per colour</strong>, <strong>1 pet per row and column</strong>, and <strong>pets can't touch</strong>.</li>
<li>With <strong>Auto-X</strong> on, squares that can no longer hold a pet are crossed out for you.</li>
<li>Use <strong>Undo</strong>, <strong>Restart</strong> or a <strong>Hint</strong> if you get stuck.</li>
<li>Play levels in order, choose any level, or try the <strong>Daily Puzzle</strong>.</li>
</ul>
<h3>Tips to solve</h3>
<ul>
<li>Start with the <strong>smallest colour region</strong> — it has the fewest possible spots.</li>
<li>If a colour sits entirely inside one row, no other colour can use that row.</li>
<li>Placing a pet rules out all 8 squares around it. Cross them out to see the next move.</li>
<li>Every puzzle has one solution that can be found by logic — no guessing needed.</li>
</ul>
<p>Collect pets as you progress. Free, no download, perfect for a quick brain break.</p>
""")

add("Sudoku", "soduku", "Puzzle, Logic",
"Classic number puzzles from Easy to Expert, a Daily Challenge, and Sudoku Duel against a bot or friend.",
"Sudoku — Free Online Puzzles, Daily & 2 Player Duel",
"Play Sudoku free online from Easy to Expert, solve the Daily Challenge, or race a bot or friend in Sudoku Duel. Notes, hints and undo included.",
"""
<p><strong>Sudoku</strong> is the world's favourite number puzzle. Fill a 9×9 grid so that every row, every column and every 3×3 box contains the numbers 1 to 9 exactly once. Every puzzle here has one unique solution.</p>
<h3>How to play</h3>
<ul>
<li>Choose a level: <strong>Easy, Medium, Hard</strong> or <strong>Expert</strong> — or play today's <strong>Daily Challenge</strong>.</li>
<li>Tap an empty cell, then tap a number to fill it in.</li>
<li>Turn on <strong>Notes</strong> to pencil in small candidate numbers.</li>
<li>Three mistakes and the game ends. Use <strong>Undo</strong>, <strong>Erase</strong> or a <strong>Hint</strong> when you need help.</li>
<li><strong>Sudoku Duel:</strong> race a bot or a friend on the same board — each correct number scores a point.</li>
</ul>
<h3>Solving tips</h3>
<ul>
<li><strong>Scan</strong> each number 1–9 across the grid to find where it must go in each box.</li>
<li>Look for cells with only <strong>one possible number</strong> left.</li>
<li>Use notes on harder puzzles. If two cells in a row can only be the same two numbers, remove those numbers from the rest of that row.</li>
<li>Never guess — Sudoku is solved with pure logic.</li>
</ul>
<p>Your game is saved so you can <strong>Continue</strong> later. Free on phone, tablet and computer.</p>
""")

add("Dominoes", "dominoes", "Strategy, Classic",
"Classic Draw Dominoes with a double-six set. Match the ends, empty your hand and score the pips left.",
"Dominoes — Play Free Online vs Bot or 2 Players",
"Play Dominoes free online: classic Draw game with a double-six set. Match the ends, draw from the boneyard and race to 50, 100 or 150 points.",
"""
<p><strong>Dominoes</strong> is one of the world's best-loved tile games. This version plays classic <strong>Draw Dominoes</strong> with a double-six set of 28 tiles. Match numbers on the ends of the line, empty your hand first and score points.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>Play vs Bot</strong> (Easy, Normal, Hard) or <strong>2 Players</strong>, and a target score of 50, 100 or 150.</li>
<li>Each player gets 7 tiles. The rest form the <strong>boneyard</strong>.</li>
<li>On your turn, play a tile whose number matches one open end of the line. Choose the <strong>left</strong> or <strong>right</strong> end.</li>
<li>Can't play? <strong>Draw</strong> from the boneyard until you can. If the boneyard is empty, <strong>Pass</strong>.</li>
<li>The first player to empty their hand wins the round and scores the pips left in the opponent's hand. If nobody can move, the lowest hand wins.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Play your <strong>heavy tiles</strong> (high numbers) early so you aren't caught holding them.</li>
<li>Keep a variety of numbers so you always have a match.</li>
<li>Watch which numbers your opponent can't play — and keep those ends open.</li>
</ul>
<p>Free online, no download, on any device.</p>
""")

add("Word Guess", "word-guess", "Word, Puzzle",
"Find the hidden 5-letter word in six tries. Daily word, unlimited play, race the bot or challenge a friend.",
"Word Guess — Free Daily 5-Letter Word Puzzle",
"Play Word Guess free: find the hidden five-letter word in six tries with colour clues. Daily word, unlimited games, race a bot or a friend.",
"""
<p><strong>Word Guess</strong> is a daily word puzzle for everyone who loves words. You have <strong>six tries</strong> to find a hidden five-letter word. After every guess the tiles change colour to show how close you are.</p>
<h3>How to play</h3>
<ul>
<li>Type any real five-letter word and press Enter.</li>
<li><strong>Green</strong>: the letter is in the word and in the right spot.</li>
<li><strong>Yellow</strong>: the letter is in the word but in a different spot.</li>
<li><strong>Grey</strong>: the letter is not in the word.</li>
<li>Find the word within six guesses to win.</li>
</ul>
<h3>Game modes</h3>
<ul>
<li><strong>Daily Word</strong> — one new puzzle every day. Keep your streak going!</li>
<li><strong>Unlimited</strong> — play as many words as you like.</li>
<li><strong>Race the Bot</strong> — Easy, Normal or Genius bot tries to solve the same word.</li>
<li><strong>2 Players</strong> — set a secret word for a friend.</li>
<li><strong>Hard mode</strong> — you must use the hints you have found.</li>
</ul>
<h3>Tips</h3>
<ul>
<li>Start with a word full of common letters, like <em>CRANE</em> or <em>SLATE</em>.</li>
<li>Use your second guess to test new letters instead of repeating old ones.</li>
<li>Remember that letters can appear twice.</li>
</ul>
<p>Free on phone, tablet and computer.</p>
""")

add("Minesweeper", "minesweeper", "Puzzle, Logic",
"Clear the field using number clues without touching a mine. Classic levels plus a 2-player Mine Hunt.",
"Minesweeper — Free Classic Game Online & Mine Hunt",
"Play Minesweeper free online: Beginner, Medium and Expert boards, safe first click and best times. Or try Mine Hunt duel vs a bot or friend.",
"""
<p><strong>Minesweeper</strong> is the legendary logic puzzle where every number is a clue. Clear every safe square on the board without uncovering a mine.</p>
<h3>How to play (Classic)</h3>
<ul>
<li>Choose <strong>Beginner, Medium</strong> or <strong>Expert</strong>. Your first click is always safe.</li>
<li>Tap a square to dig. A number shows how many mines touch that square (including diagonals).</li>
<li>Long-press or right-click to place a <strong>flag</strong> where you think a mine is.</li>
<li>Tap a number whose mines are all flagged to <strong>chord</strong> — it opens all its other neighbours at once.</li>
<li>Uncover every safe square to win. Hit a mine and it's game over.</li>
</ul>
<h3>Mine Hunt (2 players)</h3>
<p>A friendly twist: this time you <em>want</em> to find mines. Take turns digging; find a mine and you score a point and go again. The first to 26 mines wins. Play against an Easy, Normal or Hard bot, or a friend.</p>
<h3>Tips</h3>
<ul>
<li>A <strong>1</strong> touching only one hidden square means that square is a mine.</li>
<li>Learn the <strong>1-2-1</strong> pattern on walls: the mines sit under the 1s.</li>
<li>Use chording to play fast once you're confident.</li>
</ul>
<p>Best times are saved. Free on any device.</p>
""")

add("Dots and Boxes", "dots-and-boxes", "Strategy, Classic",
"Take turns drawing lines. Close the fourth side of a box to claim it and move again. Most boxes wins.",
"Dots and Boxes — Free Game vs Computer or 2 Players",
"Play Dots and Boxes free online: join dots, close boxes and steal chains. Boards from 3×3 to 6×6 against the computer or a friend.",
"""
<p><strong>Dots and Boxes</strong> is the classic pencil-and-paper game loved by kids and mathematicians alike. Players take turns joining dots. Complete the fourth side of a box to claim it — and take another turn.</p>
<h3>How to play</h3>
<ul>
<li>Choose a board size from <strong>3×3</strong> to <strong>6×6</strong>, and play the computer (Easy, Normal, Hard) or a friend.</li>
<li>On your turn, tap between two neighbouring dots to draw one line.</li>
<li>If your line closes a box, you win that box and must draw again.</li>
<li>When all lines are drawn, the player with the most boxes wins.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Avoid drawing the <strong>third side</strong> of a box — it hands the box to your opponent.</li>
<li>Late in the game the board breaks into <strong>chains</strong> of boxes. Try to make your opponent open the first long chain.</li>
<li>Expert trick: when you take a chain, sometimes leave the last two boxes for your opponent (a <strong>double-cross</strong>). They must then open the next, longer chain for you.</li>
<li>Count the long chains — controlling them usually decides the game.</li>
</ul>
<p>Simple to learn, surprisingly deep to master. Undo and restart anytime. Free in your browser.</p>
""")

add("Chess", "chess", "Strategy, Classic",
"The king of games. Play the computer at four levels or a friend on one device, with hints and undo.",
"Chess — Play Free Online vs Computer or 2 Players",
"Play chess online free with every official rule. Beat the computer at four levels or play a friend on one device. Hints, undo and board flip.",
"""
<p><strong>Chess</strong> is the world's most famous strategy game. Two armies of 16 pieces face each other on an 8×8 board. Your goal is to <strong>checkmate</strong> the enemy king — attack it so it has no way to escape.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>Play vs Computer</strong> (Beginner, Easy, Medium, Hard) and your colour, or <strong>2 Players</strong> on the same device.</li>
<li>Tap a piece to see its legal moves, then tap a highlighted square.</li>
<li><strong>Pawn</strong> moves forward and captures diagonally. <strong>Knight</strong> jumps in an L shape. <strong>Bishop</strong> moves diagonally, <strong>Rook</strong> in straight lines, <strong>Queen</strong> in any direction, <strong>King</strong> one square.</li>
<li>Special moves are included: castling, en passant and pawn promotion.</li>
<li>Use <strong>Undo</strong>, <strong>Hint</strong>, <strong>Flip</strong> or <strong>Resign</strong> anytime.</li>
</ul>
<h3>Beginner tips</h3>
<ul>
<li>Control the <strong>centre</strong> with your pawns and pieces.</li>
<li>Develop knights and bishops early, then <strong>castle</strong> to keep your king safe.</li>
<li>Before every move ask: what is my opponent threatening?</li>
<li>Don't move your queen out too early — she can be chased around.</li>
<li>Count pieces: a queen is worth about 9 pawns, a rook 5, a bishop or knight 3.</li>
</ul>
<p>Great for beginners learning the moves and for quick games. Free on any device.</p>
""")

add("Checkers", "checkers", "Strategy, Classic",
"Jump, capture and crown your kings. Standard 8×8 rules vs the computer or a friend.",
"Checkers — Free Draughts Game vs Computer or 2 Players",
"Play Checkers (Draughts) free online with standard rules: forced captures, multi-jumps and kings. Easy, Normal or Hard computer, or 2 players.",
"""
<p><strong>Checkers</strong> (called Draughts in the UK) is one of the oldest and best-loved strategy games. This version follows standard American rules on an 8×8 board.</p>
<h3>How to play</h3>
<ul>
<li>Choose <strong>Play vs Computer</strong> (Easy, Normal, Hard) or <strong>2 Players</strong> on the same device.</li>
<li>Red moves first. Pieces move one square <strong>diagonally forward</strong> on the dark squares.</li>
<li>Capture by <strong>jumping</strong> over an enemy piece into the empty square behind it. If you can capture, you must.</li>
<li>After a jump, keep jumping if you can — <strong>multi-jumps</strong> can capture several pieces in one turn.</li>
<li>Reach the far row and your piece is crowned a <strong>king</strong>, which can move diagonally backwards too.</li>
<li>Win by capturing all enemy pieces or leaving them with no legal move.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Keep your <strong>back row</strong> filled as long as possible to stop enemy kings.</li>
<li>Move pieces in pairs so they protect each other.</li>
<li>Use forced captures to your advantage — offer one piece to win two.</li>
<li>Kings are powerful. Race to crown one in the endgame.</li>
</ul>
<p>Undo and restart anytime. Free in your browser on phone, tablet or computer.</p>
""")

add("Crazy Eights", "crazy-eights", "Cards, Family",
"Match the suit or rank, play wild eights to change the suit, and race to empty your hand. 2–4 players.",
"Crazy Eights — Free Card Game vs Computer or Friends",
"Play Crazy Eights free online: match suit or rank, use wild eights and empty your hand first. 2 to 4 players vs the computer or pass and play.",
"""
<p><strong>Crazy Eights</strong> is a classic shedding card game for 2 to 4 players and the ancestor of many popular store-bought card games. Match the top card by suit or rank, use wild eights to change the suit, and be the first to empty your hand.</p>
<h3>How to play</h3>
<ul>
<li>Choose the number of players (2–4), the rules, the game length and the computer level — or <strong>Pass &amp; Play</strong> with friends.</li>
<li>Each player gets a hand of cards. One card starts the discard pile.</li>
<li>On your turn, play a card that matches the top card's <strong>suit</strong> or <strong>rank</strong>.</li>
<li><strong>Eights are wild.</strong> Play an 8 at any time and choose the new suit.</li>
<li>Can't play? Draw a card. If it fits you may play it, or <strong>Keep &amp; pass</strong>.</li>
<li>First to empty their hand wins the round. Play one round or <strong>Match to 100</strong> points.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Save your <strong>8s</strong> for when you are stuck — don't waste them early.</li>
<li>Change to the suit you hold the most of.</li>
<li>Watch what suits opponents can't play and keep switching to them.</li>
<li>The <strong>Action cards</strong> rule adds skips, reverses and draw cards for extra fun.</li>
</ul>
<p>Free online, no download, on any device.</p>
""")

add("Gomoku", "gomoku", "Strategy, Classic",
"Place stones on the board and get exactly five in a row. Simple rules, endless tactics.",
"Gomoku — Free Five in a Row Game vs Computer",
"Play Gomoku (Five in a Row) free online on a 13×13 or 15×15 board. Beat the Easy, Normal or Hard computer or a friend. Undo anytime.",
"""
<p><strong>Gomoku</strong>, also known as Five in a Row or Gobang, is a classic strategy game from Japan played on a Go board. It takes seconds to learn and a lifetime to master.</p>
<h3>How to play</h3>
<ul>
<li>Choose a <strong>13×13</strong> or <strong>15×15</strong> board, and play the computer (Easy, Normal, Hard) or a friend.</li>
<li>Black plays first. Players take turns placing one stone on any empty intersection.</li>
<li>Stones never move and are never captured.</li>
<li>The first player to make an unbroken line of <strong>five</strong> stones — across, down or diagonal — wins.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>An <strong>open four</strong> (four in a row with both ends empty) cannot be stopped — that's a guaranteed win.</li>
<li>Watch for your opponent's <strong>open threes</strong>. Block them before they become open fours.</li>
<li>Build <strong>double threats</strong>, like a four and an open three at the same time.</li>
<li>Play near the centre and near your own stones; scattered stones are weak.</li>
<li>Attack when you can — making threats forces your opponent to defend.</li>
</ul>
<p>Undo and restart anytime. Free to play in your browser on phone, tablet or computer.</p>
""")

add("Hangman", "hangman", "Word, Kids",
"Guess the hidden word one letter at a time before the drawing is finished. Solo or 2 players.",
"Hangman — Free Word Guessing Game, Solo or 2 Players",
"Play Hangman free online: guess the word one letter at a time across twelve themed categories, or set a secret word for a friend.",
"""
<p><strong>Hangman</strong> is the classic pencil-and-paper word game. Guess the hidden word one letter at a time before the drawing is complete. It's a fun way to build vocabulary and spelling.</p>
<h3>How to play</h3>
<ul>
<li><strong>Play Solo:</strong> pick a category (such as Animals) and a word length — short, any or long.</li>
<li><strong>2 Players:</strong> Player 1 types a secret word, hides it and passes the device. Player 2 guesses.</li>
<li>Tap a letter to guess. If it is in the word, every place it appears is revealed.</li>
<li>Each wrong letter costs a life ❤️ and adds to the drawing. You have <strong>6 lives</strong>.</li>
<li>Reveal the whole word before you run out of lives to win.</li>
<li>Earn coins 🪙 and spend 3 to <strong>reveal a letter</strong> when you are stuck.</li>
</ul>
<h3>Tips</h3>
<ul>
<li>Start with common vowels: <strong>E, A, O, I</strong>.</li>
<li>Then try popular consonants: <strong>T, N, S, R, L</strong>.</li>
<li>Use the category as a clue — and look at the word length and pattern.</li>
<li>Save rare letters like Q, X and Z until the end.</li>
</ul>
<p>Free on any device. Great for kids learning to spell.</p>
""")

add("Ludo", "ludo", "Family, Dice",
"Roll, race and capture. Bring all four tokens home against the computer or 2–4 friends.",
"Ludo — Play Free Online vs Computer or 2–4 Players",
"Play Ludo free online: roll the dice, race your four tokens home and capture rivals. Play the Easy, Normal or Hard computer or 2–4 friends.",
"""
<p><strong>Ludo</strong> is the much-loved family race game that comes from the ancient Indian game Pachisi. Two to four players race their four tokens around the board and into their home triangle, capturing rivals along the way.</p>
<h3>How to play</h3>
<ul>
<li>Choose 2, 3 or 4 players, the computer level and game speed — or <strong>Pass &amp; Play</strong> with friends.</li>
<li>Tap the dice to roll. You need a <strong>6</strong> to move a token out of your yard onto your start square.</li>
<li>Move one token forward by the number rolled. Rolling a 6 gives you another turn.</li>
<li>Land on an opponent's token to <strong>capture</strong> it and send it back to their yard. Safe squares (stars) protect tokens.</li>
<li>Move all four tokens around the board and into your home to win. You need the exact number to finish.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Get several tokens out early so you have more choices each roll.</li>
<li>Don't stop just in front of an opponent's token — they may capture you.</li>
<li>Use safe squares to wait for a good roll.</li>
<li>Capture when you can; it costs your rival a lot of time.</li>
</ul>
<p>Free online on phone, tablet or computer.</p>
""")

add("Mancala", "mancala", "Strategy, Classic",
"Sow stones around the board, capture your rival's stones and fill your store. Ancient Kalah rules.",
"Mancala — Free Kalah Stone Game vs Computer or Friend",
"Play Mancala (Kalah) free online: sow stones, earn extra turns, capture and fill your store. Play the Easy, Normal or Hard computer or a friend.",
"""
<p><strong>Mancala</strong> is a family of “count and capture” games played for thousands of years across Africa and Asia. This version plays <strong>Kalah</strong>, the most popular mancala game today: six pits each, a store at each end, extra turns and captures.</p>
<h3>How to play</h3>
<ul>
<li>Choose 3 to 6 stones per pit and play the computer (Easy, Normal, Hard) or a friend.</li>
<li>Tap one of your highlighted pits. All its stones are <strong>sown</strong> one per pit, counter-clockwise, including into your own store (but not your opponent's).</li>
<li>If your last stone lands in <strong>your store</strong>, you get another turn.</li>
<li>If your last stone lands in an <strong>empty pit on your side</strong>, you capture it plus all stones in the opposite pit.</li>
<li>When one side is empty, the other player collects their remaining stones. Most stones in the store wins.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Look for pits that land exactly in your store — chain several extra turns together.</li>
<li>Play from the pit closest to your store first; it's easiest to time.</li>
<li>Watch your opponent's empty pits to avoid being captured.</li>
<li>Hoarding stones in one pit can set up a big move later.</li>
</ul>
<p>Free on any device, no download.</p>
""")

add("Nine Men's Morris", "ninr-mens-morris", "Strategy, Classic",
"Form mills of three, capture pieces and trap your rival in this ancient strategy game.",
"Nine Men's Morris — Free Mill Game vs Computer",
"Play Nine Men's Morris free online: place and move pieces, form mills of three and capture. Play the Easy, Normal or Hard computer or a friend.",
"""
<p><strong>Nine Men's Morris</strong> — also called Mills, Merels or Mühle — is a strategy board game played since Roman times. Each player has nine pieces. Make lines of three (called <strong>mills</strong>) to capture your opponent's pieces.</p>
<h3>How to play</h3>
<ul>
<li><strong>Placing:</strong> players take turns putting their 9 pieces on empty points of the board.</li>
<li><strong>Moving:</strong> once all pieces are placed, slide a piece along a line to a neighbouring empty point.</li>
<li><strong>Mills:</strong> each time you make three in a row along a line, remove one enemy piece. Pieces in a mill are protected unless no other pieces are left.</li>
<li><strong>Flying:</strong> when a player is down to three pieces, they may move a piece to any empty point.</li>
<li>You win when your opponent has only two pieces left or cannot move.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Don't rush to make mills while placing — keep your pieces <strong>flexible</strong>.</li>
<li>Points where lines cross are the strongest spots.</li>
<li>Build a “<strong>running mill</strong>”: a piece that moves out and back in to make a mill every two turns.</li>
<li>Always block when your opponent has two in a row with an empty third point.</li>
</ul>
<p>Play the computer or a friend on the same device. Free in your browser.</p>
""")

add("Solitaire", "solitiare", "Cards, Classic",
"The classic Klondike patience card game. Draw 1 or Draw 3, with hints, undo and a Daily Deal.",
"Solitaire — Free Klondike Card Game Online",
"Play Klondike Solitaire free online: Draw 1 or Draw 3, drag or tap to move, unlimited undo, hints, auto-finish and a new Daily Deal every day.",
"""
<p><strong>Klondike Solitaire</strong> is the world's most played patience card game. Sort a shuffled 52-card deck into four suit piles from Ace to King using seven tableau columns.</p>
<h3>How to play</h3>
<ul>
<li><strong>Goal:</strong> move all cards to the four <strong>foundations</strong>, one per suit, from Ace up to King.</li>
<li>In the seven <strong>tableau</strong> columns, build down in <strong>alternating colours</strong> (a red 9 on a black 10).</li>
<li>You can move a whole run of face-up cards to another column.</li>
<li>Only a <strong>King</strong> (or a run starting with a King) can fill an empty column.</li>
<li>Tap the stock to turn over cards: <strong>Draw 1</strong> is easier, <strong>Draw 3</strong> is the classic challenge.</li>
<li>Drag cards or simply tap a card to move it to the best spot.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Always uncover face-down cards in the tableau first — especially in the biggest columns.</li>
<li>Don't empty a column unless you have a King ready to move there.</li>
<li>Don't rush cards to the foundation if you still need them to build on.</li>
<li>Stuck? Use <strong>Hint</strong> or <strong>Undo</strong>. When all cards are face up, <strong>Auto finish</strong> does the rest.</li>
</ul>
<p>Try the <strong>Daily Deal</strong> and track your time, moves and points. Free on any device.</p>
""")

add("Water Sort", "water-sort", "Puzzle, Relaxing",
"Pour coloured water between tubes until every tube holds one colour. Endless levels and a daily puzzle.",
"Water Sort Puzzle — Free Color Sorting Game Online",
"Play Water Sort free: pour coloured water between tubes until each holds one colour. Hundreds of levels, a daily puzzle, undo and an extra tube.",
"""
<p><strong>Water Sort</strong> is a calm but surprisingly deep colour sorting puzzle. Each tube holds up to four layers of coloured water. Pour them around until every tube contains a single colour.</p>
<h3>How to play</h3>
<ul>
<li>Tap a tube to lift it, then tap another tube to pour.</li>
<li>You can only pour onto the <strong>same colour</strong> or into an <strong>empty tube</strong>.</li>
<li>Each tube holds at most four layers. Matching layers on top pour together.</li>
<li>Finish the level when every tube is either full of one colour or empty.</li>
<li>Stuck? Use <strong>Undo</strong>, <strong>Restart</strong>, or add an extra tube with <strong>+ Tube</strong>.</li>
</ul>
<h3>Tips to solve</h3>
<ul>
<li>Keep at least one tube <strong>empty</strong> as long as you can — it's your most useful space.</li>
<li>Look for colours that are already near the top of several tubes and gather them together.</li>
<li>Think a few pours ahead before you fill your last empty tube.</li>
<li>Finishing one colour early frees up room for the rest.</li>
</ul>
<p>Endless generated levels, a <strong>Daily Puzzle</strong> and a level picker. Relaxing, free and works on phone, tablet or computer.</p>
""")

add("Word Search", "word-search", "Word, Puzzle",
"Swipe to find every hidden word in the letter grid. 16 themes, daily puzzle and a 2-player race.",
"Word Search Puzzle — Free Online Word Find Game",
"Play Word Search free online: find hidden words in a letter grid. 16 themes, Easy to Hard, a daily puzzle and a 2-player race. No download.",
"""
<p><strong>Word Search</strong> (also called word find) hides a list of themed words inside a grid of letters. Spot them, swipe across them and watch the list shrink.</p>
<h3>How to play</h3>
<ul>
<li>Choose a <strong>difficulty</strong> (Easy, Normal, Hard) and one of <strong>16 themes</strong>.</li>
<li>Find each word from the list hidden in the grid.</li>
<li>Swipe from the first letter to the last letter to circle the word.</li>
<li>Words can run across, down or diagonally — and on harder levels, backwards too.</li>
<li>Find every word to finish the puzzle. Use a <strong>Hint</strong> if you're stuck.</li>
</ul>
<h3>Game modes</h3>
<ul>
<li><strong>Play</strong> — a new puzzle in your chosen theme.</li>
<li><strong>Daily Puzzle</strong> — the same puzzle for everyone, every day.</li>
<li><strong>2 Players · Race</strong> — take turns or race a friend to find the most words.</li>
</ul>
<h3>Tips</h3>
<ul>
<li>Look for rare letters like <strong>Q, Z, X, J</strong> — they stand out in the grid.</li>
<li>Scan row by row for the first letter of a word, then check all eight directions.</li>
<li>Search for double letters such as <em>LL</em> or <em>OO</em>.</li>
</ul>
<p>Relaxing, great for kids and adults, and free on any device.</p>
""")

add("Color Clash", "color-clash", "Cards, Family",
"Match the colour or symbol, play skips, reverses and wild draws, and be first to empty your hand.",
"Color Clash — Free Colour Matching Card Game Online",
"Play Color Clash free: match colour or number, use skip, reverse, +2 and wild cards, and empty your hand before three computer players.",
"""
<p><strong>Color Clash</strong> is a fast, colourful card game for the whole family. You play against three computer players. Match cards by colour or by symbol and be the first to get rid of every card in your hand.</p>
<h3>How to play</h3>
<ul>
<li>Everyone starts with 7 cards. On your turn, play a card that matches the <strong>colour</strong> or the <strong>number/symbol</strong> on the discard pile.</li>
<li><strong>⊘ Skip:</strong> the next player loses their turn.</li>
<li><strong>⇄ Reverse:</strong> the direction of play changes.</li>
<li><strong>+2:</strong> the next player draws two cards and is skipped.</li>
<li><strong>★ Wild:</strong> choose the new colour. <strong>+4 Wild:</strong> choose a colour and the next player draws four — only allowed when you have no card of the current colour.</li>
<li>Can't play? Tap the deck to draw a card. If it fits, you may play it straight away.</li>
<li>About to go down to one card? Press <strong>LAST CARD!</strong> first, or you draw two as a penalty.</li>
</ul>
<h3>Scoring</h3>
<p>The winner of each round scores the cards left in the other hands: numbers count their face value, action cards 20 and wild cards 50.</p>
<h3>Tips to win</h3>
<ul>
<li>Keep your wild cards for the end, when you are stuck.</li>
<li>When an opponent is down to one or two cards, hit them with skips and draw cards.</li>
<li>Change to the colour you hold the most of.</li>
</ul>
<p>Free to play in your browser on phone, tablet or computer.</p>
""")

add("Estate Empire", "estate-empire", "Strategy, Family",
"Roll, buy streets, build houses and hotels, collect rent and bankrupt your rivals. Play 1–3 bots.",
"Estate Empire — Free Property Trading Board Game",
"Play Estate Empire free online: roll the dice, buy streets, build houses and hotels and collect rent. Beat 1 to 3 computer players.",
"""
<p><strong>Estate Empire</strong> is a property trading board game for 2 to 4 players. Travel around a city of colourful streets, bus depots and utilities. Buy property, build houses and hotels, and collect rent until your rivals go bankrupt.</p>
<h3>How to play</h3>
<ul>
<li>Everyone starts with <strong>$1500</strong>. Tap <strong>Roll</strong> to throw two dice and move around the board.</li>
<li>Land on an unowned street, bus depot or utility and you may <strong>buy</strong> it.</li>
<li>When others land on your property, they pay you <strong>rent</strong>.</li>
<li>Own every street of one colour to <strong>double the rent</strong> and start <strong>building</strong> houses — evenly across the set — and finally a hotel.</li>
<li>Pass <strong>START</strong> to collect $200. Fortune and Town Fund cards bring surprises.</li>
<li>Rolling doubles gives you another roll, but three doubles in a row sends you to the <strong>Lockup</strong>.</li>
<li>Click your property to build, sell or mortgage. Click a rival's property to make a cash offer.</li>
</ul>
<h3>Winning</h3>
<p>Run out of money and you are bankrupt. The last player standing wins — or press <strong>Finish &amp; count</strong> and the player with the highest net worth wins.</p>
<h3>Tips to win</h3>
<ul>
<li>Buy almost everything early; completing colour sets is the key.</li>
<li>Three houses on a set is where rent really jumps.</li>
<li>Keep some cash for rent, and mortgage single streets before selling houses.</li>
</ul>
<p>Free, no download, on any device.</p>
""")

add("Five Chips", "five-chips", "Strategy, Cards",
"Play a card, place a chip on its square and make two lines of five before the bot does.",
"Five Chips — Free Card & Chip Strategy Game Online",
"Play Five Chips free: play cards to place chips on a board of cards and make two lines of five. Use wild and remove jacks to beat the bot.",
"""
<p><strong>Five Chips</strong> is a strategy game that mixes cards and a board. Every card in a deck (except jacks) appears twice on a 10×10 board. Play a card from your hand, place your chip on a matching square and try to build lines of five.</p>
<h3>How to play</h3>
<ul>
<li>You and the bot each hold 7 cards. On your turn, tap a card in your hand, then tap a highlighted square to place your chip.</li>
<li>Make a line of <strong>five chips</strong> in a row — across, down or diagonal. The striped corner squares are free and count for everyone.</li>
<li>Complete <strong>two lines</strong> to win. Two lines may share one chip.</li>
<li><strong>J♦ and J♣ are wild:</strong> place a chip on any empty square.</li>
<li><strong>J♠ and J♥ remove:</strong> take away one opponent chip that is not part of a finished line.</li>
<li>If both squares for a card are already taken, the card is <strong>dead</strong> — swap it for a new one.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Use the free corners — they are an easy start for a line.</li>
<li>Block the bot as soon as it has three or four in a row.</li>
<li>Save wild and remove jacks for the moment they decide the game.</li>
<li>Build lines that cross each other so one chip helps twice.</li>
</ul>
<p>Choose an Easy or Normal bot. Free on any device.</p>
""")

add("Hex Harvest", "hex-harvest", "Strategy",
"Harvest resources, build roads, villages and towns on a hex island. First to 10 points wins.",
"Hex Harvest — Free Island Settling Strategy Game",
"Play Hex Harvest free online: roll dice, harvest timber, clay, wheat, fleece and stone, build villages and towns, and reach 10 points first.",
"""
<p><strong>Hex Harvest</strong> is a strategy game about settling an island. The island is made of hexagon tiles that produce resources. Build roads, villages and towns to collect more resources — and be the first to reach <strong>10 victory points</strong>.</p>
<h3>How to play</h3>
<ul>
<li><strong>Setup:</strong> everyone places a village and a road, then a second pair in reverse order. Your second village gives you starting resources.</li>
<li><strong>Each turn:</strong> roll two dice. Every hex with that number produces its resource for each village (1) or town (2) on its corners.</li>
<li><strong>Build:</strong> Road = timber + clay. Village = timber + clay + fleece + wheat. Town (upgrade) = 2 wheat + 3 stone.</li>
<li>Villages must touch your road and can't sit next to another village.</li>
<li><strong>Trade</strong> with the bank: 4 of one resource for 1 of any other.</li>
<li><strong>Rolling a 7:</strong> players with more than 7 cards discard half, and the roller moves the bandit — that hex stops producing — and steals a card.</li>
</ul>
<h3>Scoring</h3>
<p>Village = 1 point, town = 2 points, and the longest road (at least 5) = 2 points.</p>
<h3>Tips to win</h3>
<ul>
<li>Settle on numbers rolled often: <strong>6 and 8</strong>, then 5 and 9. More dots = more often.</li>
<li>Get a mix of resources so you rarely need 4-for-1 trades.</li>
<li>Towns double your income — upgrade when you can.</li>
</ul>
<p>Play against 1 to 3 bots. Free in your browser.</p>
""")

add("Letter Grid", "letter-grid", "Word, Strategy",
"Build crossword-style words on bonus squares and outscore the word bot. Easy, Normal or Hard.",
"Letter Grid — Free Crossword Word Tile Game Online",
"Play Letter Grid free: place letter tiles to build crossword words on bonus squares and outscore the bot. Easy, Normal or Hard levels.",
"""
<p><strong>Letter Grid</strong> is a crossword-style word game. Use your seven letter tiles to build words on a 15×15 board, land on bonus squares for big scores and beat the computer.</p>
<h3>How to play</h3>
<ul>
<li>Tap a tile in your rack, then tap a square on the board. Tap a placed tile to take it back.</li>
<li>All tiles in one turn must be in a <strong>single row or column</strong> and join the words already on the board. The first word must cover the ★ centre.</li>
<li>Every new word you make — including words formed across — must be a real English word.</li>
<li>Press <strong>Play word</strong> to score. Your rack is refilled from the bag.</li>
<li>You can also <strong>Shuffle</strong> your rack, <strong>Swap</strong> tiles, or <strong>Pass</strong>.</li>
</ul>
<h3>Scoring</h3>
<ul>
<li>Each letter has a value (common letters 1, rare letters like Q and Z 10).</li>
<li><strong>2× / 3× LTR</strong> squares multiply a letter; <strong>2× / 3× WORD</strong> squares multiply the whole word — only when you first cover them.</li>
<li>Use all 7 tiles in one turn for a <strong>+50 bonus</strong>. The blank tile can be any letter (worth 0).</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Short words with high-value letters on bonus squares score more than long plain words.</li>
<li>Play parallel to existing words to make several words at once.</li>
<li>Keep a good mix of vowels and consonants in your rack.</li>
</ul>
<p>Free, works offline once loaded, on any device.</p>
""")

add("Magnet Stones", "magnet-stones", "Skill, Family",
"Place magnetic stones inside the cord without letting them click together. First to place all wins.",
"Magnet Stones — Free Magnetic Skill Game Online",
"Play Magnet Stones free: place magnetic stones inside the cord without letting them snap together. Beat 1 to 3 bots and place all your stones first.",
"""
<p><strong>Magnet Stones</strong> is a tense game of skill and nerve. Every stone is a strong magnet. Take turns placing stones inside the cord — but if they get too close, they <strong>click</strong> together and you must take them back!</p>
<h3>How to play</h3>
<ul>
<li>Choose how many bots to play (1 to 3). The 24 stones are shared out between all players.</li>
<li>On your turn, click or tap inside the cord to place <strong>one stone</strong>.</li>
<li>Stones that are close enough pull towards each other. If any stones click together, the player who just placed must take back <strong>every stone that clicked</strong>.</li>
<li>The first player to place all of their stones wins.</li>
<li>Tick <strong>Show fields</strong> to see each stone's danger zone (easier mode).</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Place stones in the <strong>biggest empty gaps</strong>, as far from others as possible.</li>
<li>Remember that a moving stone can pull in others on its way — leave extra room.</li>
<li>Late in the game space is tight; plan where your last stones will go.</li>
<li>Start with fields shown to learn the range, then turn them off for a real challenge.</li>
</ul>
<p>A quick game for all ages. Free in your browser on phone, tablet or computer.</p>
""")

add("Manor Mystery", "manor-mystry", "Deduction, Strategy",
"Who did it, with what, and where? Move through the manor, make suggestions and solve the case.",
"Manor Mystery — Free Murder Mystery Deduction Game",
"Play Manor Mystery free: explore the manor, question suspects and use your notes to find who did it, with what and where. Beat three bot detectives.",
"""
<p><strong>Manor Mystery</strong> is a whodunit deduction game. A crime has happened in the manor. Three secret cards — one <strong>suspect</strong>, one <strong>tool</strong> and one <strong>room</strong> — are hidden in the case file. Work out all three before the three bot detectives do.</p>
<h3>How to play</h3>
<ul>
<li>All other cards are dealt to the four detectives. The cards in your hand cannot be the answer.</li>
<li>On your turn, walk to a neighbouring room. Corner rooms have <strong>secret passages</strong> to the opposite corner.</li>
<li>Make a <strong>suggestion</strong>: a suspect and a tool, in the room you are in.</li>
<li>Going around the table, the first detective holding one of those cards must secretly show you one.</li>
<li>Your <strong>Detective notes</strong> mark your own cards and the cards shown to you. Add your own ✗ and ? marks.</li>
<li>When you are sure, make an <strong>accusation</strong>. Right — you win! Wrong — you are out.</li>
</ul>
<h3>Tips to solve the case</h3>
<ul>
<li>If nobody can disprove a suggestion, those cards are probably in the case file — unless you hold them.</li>
<li>Name one of your own cards in a suggestion to test the other two.</li>
<li>Watch who shows cards to other players; it tells you what they might hold.</li>
<li>Don't accuse early. One wrong guess ends your game.</li>
</ul>
<p>Free to play in your browser on any device.</p>
""")

add("Rail Rivals", "rail-rivels", "Strategy, Family",
"Collect train cards, claim railway routes and connect your ticket cities before rivals block you.",
"Rail Rivals — Free Railway Route Building Game",
"Play Rail Rivals free: collect train cards, claim railway routes, connect ticket cities and build the longest railway. Beat 1 to 3 bots.",
"""
<p><strong>Rail Rivals</strong> is a railway building strategy game. Collect coloured train cards, claim routes between 22 cities and connect the cities on your secret tickets before your rivals block the way.</p>
<h3>How to play</h3>
<ul>
<li>At the start, choose which <strong>tickets</strong> to keep (at least 2). Each ticket names two cities to connect.</li>
<li>On your turn do <strong>one</strong> of these:</li>
<li>• <strong>Take 2 train cards</strong> from the face-up row or the deck. A face-up 🚂 locomotive is wild but counts as your whole turn.</li>
<li>• <strong>Claim a route:</strong> tap it and pay cards of its colour equal to its length. Grey routes take any one colour. Locomotives are wild.</li>
<li>• <strong>Draw tickets:</strong> take 3 and keep at least 1.</li>
<li>When a player has 2 or fewer trains left, everyone gets one final turn.</li>
</ul>
<h3>Scoring</h3>
<ul>
<li>Routes: length 1 = 1 point, 2 = 2, 3 = 4, 4 = 7, 5 = 10, 6 = 15.</li>
<li>Completed tickets add their points; unfinished tickets <strong>subtract</strong> them.</li>
<li>The longest continuous railway earns <strong>+10</strong>.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Claim the routes you can't do without first — rivals may take them.</li>
<li>Collect cards for a few turns, then claim several routes in a row.</li>
<li>Long routes give far more points per train.</li>
</ul>
<p>Hover a ticket to light up its cities. Free on any device.</p>
""")

add("Rummy Tiles", "rummy-tiles", "Strategy, Family",
"Lay runs and groups of numbered tiles, rearrange the table and be first to empty your rack.",
"Rummy Tiles — Free Number Tile Rummy Game Online",
"Play Rummy Tiles free: build runs and groups of numbered tiles, rearrange the table and empty your rack first. Beat 1 to 3 computer players.",
"""
<p><strong>Rummy Tiles</strong> is a number tile game that mixes rummy and clever puzzles. There are tiles numbered 1 to 13 in four colours (two of each) plus two ☺ jokers. Be the first to play every tile from your rack.</p>
<h3>Valid sets</h3>
<ul>
<li><strong>Run:</strong> three or more consecutive numbers of the same colour, such as blue 4-5-6.</li>
<li><strong>Group:</strong> three or four tiles of the same number, all in different colours.</li>
<li>A <strong>joker</strong> can stand in for any tile.</li>
</ul>
<h3>How to play</h3>
<ul>
<li>Everyone starts with 14 tiles.</li>
<li>Your <strong>first meld</strong> must be new sets from your own rack worth at least <strong>30 points</strong>.</li>
<li>After that, you may <strong>rearrange anything on the table</strong> — split runs, add tiles, build new sets — as long as every set is valid when you end your turn.</li>
<li>To move tiles: tap them to select, then tap a set (or “+ new set”). Tap your rack to take back tiles you placed this turn.</li>
<li>Can't play? Press <strong>Draw &amp; pass</strong> to take a tile.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Use <strong>Sort 1-2-3</strong> and <strong>Sort by colour</strong> to spot runs and groups.</li>
<li>Hold your jokers until they unlock a big play.</li>
<li>Look at the table: one tile from your rack can often be added to an existing run.</li>
</ul>
<p>Play against 1 to 3 bots. Free on any device.</p>
""")

add("Bagh Chal", "bagh-chal", "Strategy, Classic",
"Nepal's classic hunt game: 4 tigers against 20 goats. Trap every tiger or capture 5 goats to win.",
"Bagh Chal — Play Tigers and Goats Online Free",
"Play Bagh Chal online free, the traditional tigers and goats game from Nepal. Trap all four tigers or capture five goats. Play the AI or a friend.",
"""
<p><strong>Bagh Chal</strong> (“move the tiger”) is a traditional strategy game from Nepal, played for hundreds of years on a 5 × 5 grid of lines. One side has <strong>4 tigers</strong>, the other has <strong>20 goats</strong>. The two sides want very different things, which makes every game a tense hunt.</p>
<h3>How to play</h3>
<ul>
<li>The four tigers start on the four corners. Goats start off the board.</li>
<li><strong>Goats</strong> move first. In the first phase they place one goat per turn on any empty point. Once all 20 are placed, goats move one step along a line to an empty point.</li>
<li><strong>Tigers</strong> move one step along a line, or <strong>jump over a goat</strong> to the empty point straight behind it, capturing that goat.</li>
<li>Diagonal moves are only allowed along the drawn diagonal lines.</li>
</ul>
<h3>How to win</h3>
<ul>
<li><strong>Tigers win</strong> by capturing 5 goats.</li>
<li><strong>Goats win</strong> by trapping all four tigers so none of them can move.</li>
<li>If 200 moves pass without a winner, the game is a draw.</li>
</ul>
<h3>Game modes</h3>
<ul>
<li>Play as <strong>Goats</strong> or <strong>Tigers</strong> against the computer, or choose <strong>2 Players</strong> to play a friend on one device.</li>
<li>Three AI levels: Easy, Normal and Hard. Use <strong>Undo</strong> to take back a move.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>As goats, fill the edges and corners first and keep goats in solid groups. A goat with an empty point behind it can be jumped.</li>
<li>As tigers, stay in the centre where you have the most lines, and spread out so the goats cannot block you all.</li>
<li>Goats should never hurry: patience wins the long game.</li>
</ul>
<p>Free to play in your browser on mobile, tablet or desktop. No download needed.</p>
""")

add("Mahjong Solitaire", "mahjong", "Puzzle, Classic",
"Match pairs of free tiles to clear the board. Three layouts, hints, undo and shuffle.",
"Mahjong Solitaire — Free Tile Matching Puzzle Online",
"Play Mahjong Solitaire free: match pairs of free tiles to clear the Pyramid, Fortress or Bridge layout. Every deal can be solved. Hints and undo.",
"""
<p><strong>Mahjong Solitaire</strong> is a relaxing tile matching puzzle. 108 tiles are stacked in layers, and your goal is to remove them all by matching pairs. Every deal is built to be solvable, so a clear board is always possible.</p>
<h3>How to play</h3>
<ul>
<li>Tap a <strong>free tile</strong>, then tap a matching free tile to remove both.</li>
<li>A tile is free when <strong>no tile lies on top of it</strong> and its <strong>left or right side is open</strong>. Blocked tiles look darker.</li>
<li>Tiles match when they are exactly the same: dots, bamboo, characters, winds and dragons.</li>
<li><strong>Flower</strong> tiles match any other flower, and <strong>season</strong> tiles match any other season.</li>
<li>Clear every tile to win. Your time is shown at the top.</li>
</ul>
<h3>Helpful buttons</h3>
<ul>
<li><strong>Hint</strong> flashes a pair you can take.</li>
<li><strong>Undo</strong> brings back your last pair.</li>
<li><strong>Shuffle</strong> mixes the remaining tiles when you run out of moves.</li>
<li>“Moves available” shows how many pairs you can take right now.</li>
</ul>
<h3>Layouts</h3>
<ul>
<li><strong>Pyramid</strong> — a tall stack in the middle.</li>
<li><strong>Fortress</strong> — walls and towers around a centre.</li>
<li><strong>Bridge</strong> — two wings joined by a raised path.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Free tiles from tall stacks and long rows first. They block the most tiles.</li>
<li>When three or four identical tiles are free, think about which pair opens up more of the board.</li>
<li>Don't rush the last tiles of a kind. Keep a pair for a tile that is still buried.</li>
</ul>
<p>Free to play on phone, tablet or computer. No download, no sign up.</p>
""")

add("Shade Guess", "shade-guess", "Party, Family",
"Give a one-word clue for a secret colour and let the others find it on a grid of 288 shades.",
"Shade Guess — Free Colour Clue Party Game Online",
"Play Shade Guess free: describe a secret colour with one word and guess shades on a 288 colour grid. Score by landing close. Play vs 2 bots.",
"""
<p><strong>Shade Guess</strong> is a colourful party game about how people see colour. One player secretly gets a colour from a grid of <strong>288 shades</strong> and describes it with a single word. Everyone else tries to place a marker on that exact shade.</p>
<h3>How to play</h3>
<ul>
<li>Each round one player is the <strong>clue giver</strong>. The role moves around the table each round.</li>
<li>The clue giver sees a secret colour and types a <strong>one-word clue</strong>, such as “banana”, “ocean” or “olive”.</li>
<li>Each other player taps the grid to place a marker on the colour they think it is.</li>
<li>The clue giver then gives a <strong>second word</strong>, and everyone places a second marker.</li>
<li>The secret colour is shown and points are scored. After 6 rounds, the most points wins.</li>
</ul>
<h3>Scoring</h3>
<ul>
<li>Marker on the exact square: <strong>3 points</strong>.</li>
<li>Marker next to it (one square away): <strong>2 points</strong>.</li>
<li>Marker two squares away: <strong>1 point</strong>.</li>
<li>The clue giver scores <strong>1 point</strong> for every marker within one square, so good clues pay off.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Pick clues from everyday things: fruits, flowers, gemstones, the sea and the sky.</li>
<li>Use the second word to fix the lightness, e.g. “mint” then “pale” or “dark”.</li>
<li>When guessing, aim between two possible shades. Being close still scores.</li>
</ul>
<p>Play against two computer players who understand about 170 colour words. Free in your browser on any device.</p>
""")

add("Chai Stall", "chai-stall", "Strategy, Family",
"Run a tea stall: gather spices, milk and sugar, then serve customers their perfect chai first to 18 points.",
"Chai Stall — Free Tea Making Strategy Game Online",
"Play Chai Stall free: collect lemon, mint, rose and spices from the market and serve customers perfect cups of chai. Reach 18 points to beat the bot.",
"""
<p><strong>Chai Stall</strong> is a cosy set collection game. You and a rival run tea stalls side by side in a busy market. Customers ask for cups of chai with special ingredients. Gather the right spices, serve them first and earn points and tips.</p>
<h3>How to play</h3>
<p>On your turn, take <strong>one</strong> action:</p>
<ul>
<li><strong>Market</strong> — pay 1 coin and take a whole <strong>row (➡)</strong> or <strong>column (⬇)</strong> of three spices from the 3 × 3 spice market: lemon, mint, rose, clove, cinnamon and cardamom.</li>
<li><strong>Pantry</strong> — take one <strong>milk</strong> or <strong>sugar</strong> for free.</li>
<li><strong>Serve</strong> — if your tray holds every ingredient a customer wants, serve them to score their points and collect a tip.</li>
<li><strong>Rest</strong> — gain 2 coins.</li>
</ul>
<h3>Scoring</h3>
<ul>
<li>Orders with more ingredients are worth more: 2 items = 2 points, 3 items = 4 points, 4 items = 7 points.</li>
<li>Orders <strong>without milk or sugar</strong> get +1 bonus point.</li>
<li>Your tray holds only <strong>8 items</strong>, so plan which orders you are going for.</li>
<li>The first player to reach <strong>18 points</strong> wins.</li>
</ul>
<h3>Tips to win</h3>
<ul>
<li>Look for a market row or column that fills two orders at once.</li>
<li>Watch your rival's tray. If they are one spice from a big order, take that line first.</li>
<li>Don't run out of coins. A well-timed rest keeps you buying.</li>
</ul>
<p>Play against a computer rival. Free in your browser on mobile or desktop.</p>
""")

add("Carrom", "carrom", "Sports, Classic",
"Flick the striker and sink all your coins and the red Queen before the computer does.",
"Carrom — Play Carrom Board Game Online Free",
"Play Carrom online free: aim the striker, pocket your white coins and cover the red Queen. Real physics and three bot levels. No download needed.",
"""
<p><strong>Carrom</strong> is a much-loved table game from South Asia, played on a square wooden board with a pocket in each corner. Flick the striker to knock your coins into the pockets. This version has real physics, so every shot bounces and spins just like on a real board.</p>
<h3>How to play</h3>
<ul>
<li>You play the <strong>white</strong> coins. The computer plays <strong>black</strong>.</li>
<li>Move the <strong>slider</strong> to place the striker on your baseline.</li>
<li>Press on the striker and <strong>drag back</strong> to aim, like a slingshot. The further you pull, the harder the shot. Let go to shoot.</li>
<li>Pocket one of your coins and you <strong>shoot again</strong>. Otherwise it is the other player's turn.</li>
</ul>
<h3>The Queen</h3>
<ul>
<li>The red <strong>Queen</strong> can be pocketed after you have pocketed at least one of your own coins.</li>
<li>After pocketing the Queen you must <strong>cover</strong> it by pocketing one of your coins in the same or the next shot. If you don't, the Queen goes back to the centre.</li>
<li>The Queen must be pocketed and covered before your last coin goes in.</li>
</ul>
<h3>Fouls</h3>
<ul>
<li>Pocketing the striker is a <strong>foul</strong>: one of your pocketed coins returns to the centre and your turn ends.</li>
</ul>
<h3>How to win</h3>
<p>Be the first to pocket all <strong>9 of your coins</strong> with the Queen gone. Choose Easy, Normal or Hard for the computer.</p>
<h3>Tips</h3>
<ul>
<li>Soft shots are often better. A gentle hit keeps the striker out of the pockets.</li>
<li>Line up a coin that sits close to a pocket, then aim at the side of the coin facing away from that pocket.</li>
<li>Use the side cushions for bank shots when your coins are blocked.</li>
</ul>
<p>Free to play in your browser on phone, tablet or computer.</p>
""")

add("Tower Tumble", "tower-tumble", "Skill, Party",
"Slide blocks out of a wobbly wooden tower and stack them on top. Don't be the one who knocks it over!",
"Tower Tumble — Free Block Stacking Tower Game Online",
"Play Tower Tumble free: slide wooden blocks out of a wobbly tower and stack them on top with real physics. Don't topple it! Play vs 1 to 3 bots.",
"""
<p><strong>Tower Tumble</strong> is a steady-hand stacking game with real physics. A tall tower of wooden blocks stands on the table. Players take turns pulling one block out and placing it on top. The tower grows taller and wobblier, until someone makes it fall.</p>
<h3>How to play</h3>
<ul>
<li>The tower has 16 layers. Layers alternate between <strong>three short blocks</strong> and <strong>two long blocks</strong>, so each block rests across the ones below.</li>
<li>On your turn, press on a block and <strong>drag it sideways</strong> slowly to slide it out of the tower.</li>
<li>You may not take blocks from the top layer, or from the layer below it while the top layer is still unfinished.</li>
<li>Once the block is out, <strong>tap the top of the tower</strong> to place it in a free spot.</li>
<li>Then the next player takes a turn.</li>
</ul>
<h3>How to win</h3>
<p>Whoever makes the tower <strong>fall loses</strong>. Everyone else wins! The game counts how many moves the tower survived.</p>
<h3>Tips</h3>
<ul>
<li>The middle block of a full short layer is the safest pull: the blocks on either side still hold up the layer above.</li>
<li>Edge blocks and long blocks carry more weight. Pull them out only near the top, where there is little weight above them.</li>
<li>Go slowly. A fast pull can drag the whole tower with it.</li>
</ul>
<p>Play against 1, 2 or 3 computer players. Free in your browser on mobile or desktop.</p>
""")

add("Critter Stack", "critter-stack", "Skill, Kids",
"Roll the die and stack cute critters on a tree stump. Place all of yours first, but don't let them topple!",
"Critter Stack — Free Animal Stacking Game for Kids",
"Play Critter Stack free: roll the die and stack sheep, penguins, turtles and more on a wobbly pile with real physics. Place all your critters first!",
"""
<p><strong>Critter Stack</strong> is a cheerful stacking game for all ages. Every player has the same seven critters: a sheep, penguin, turtle, hedgehog, frog, cat and snake. Take turns stacking them on a tree stump. The pile gets wobblier with every critter, and real physics decides what stays up!</p>
<h3>How to play</h3>
<ul>
<li>Tap <strong>Roll</strong>. The die tells you to stack <strong>one</strong> or <strong>two</strong> critters this turn.</li>
<li>Tap a critter in your hand, then slide your finger (or mouse) across the board to aim.</li>
<li>Use the <strong>⟲ ⟳ Turn</strong> buttons to rotate it, then press <strong>Drop!</strong></li>
<li>Wait for the stack to settle before the next critter.</li>
</ul>
<h3>When critters fall</h3>
<ul>
<li>If critters fall off the stump, the player who dropped takes back <strong>up to two</strong> of them.</li>
<li>Any other fallen critters go into the box and are out of the game.</li>
</ul>
<h3>How to win</h3>
<p>The first player to stack <strong>all of their critters</strong> wins.</p>
<h3>Tips</h3>
<ul>
<li>Flat critters like the turtle and snake make great bases for the next player — or for you.</li>
<li>Drop round critters like the sheep and hedgehog into gaps where they can't roll away.</li>
<li>Rotate long critters to bridge two others. It makes the stack stronger.</li>
</ul>
<p>Play against 1 to 3 computer players. Great for kids and families. Free on any device.</p>
""")
