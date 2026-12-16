'use strict';

(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const content = document.getElementById('screenContent');
  const guide = document.getElementById('guideText');
  const guideRow = document.querySelector('.guide-row');
  const feedback = document.getElementById('feedback');
  const progressText = document.getElementById('progressText');
  const progressFill = document.getElementById('progressFill');
  const soundButton = document.getElementById('soundButton');
  const scoreText = document.getElementById('scoreText');
  const pointReward = document.getElementById('pointReward');
  const worldImage = new Image();
  worldImage.src = 'world.jpg';

  const state = {
    screen: 'home',
    mission: 0,
    parts: new Set(),
    sound: false,
    sceneStart: performance.now(),
    launchStart: 0,
    launching: false,
    orbitStep: 0,
    orbitOutcome: null,
    orbitFailureStart: 0,
    orbitFailurePrompted: false,
    stormStep: 0,
    treesStep: 0,
    communicationStep: 0,
    gravityLessonStep: 0,
    satelliteLessonStep: 0,
    componentLessonTab: 'solar',
    componentTopicsSeen: new Set(),
    challengeIndex: 0,
    quizIndex: 0,
    quizScore: 0,
    points: 0,
    backgroundStage: 0,
    backgroundStageTarget: 0,
    gradientCurrent: [16, 24, 73],
    gradientTarget: [16, 24, 73],
    gradientCurrentSecondary: [42, 43, 119],
    gradientTargetSecondary: [42, 43, 119],
    gradientCurrentAccent: [87, 39, 117],
    gradientTargetAccent: [87, 39, 117],
    rewardTimeout: 0,
    hintIndex: 0,
    buildReviewed: false,
    history: [],
    returnScreen: null,
    buildCanvas: null,
    buildCtx: null,
    attachedPart: null,
    attachStart: 0
  };

  const PARTS = [
    {
      id: 'solar', icon: '☀️', name: 'Solar panels',
      help: 'Solar panels collect sunlight to power the satellite.',
      missing: 'Without solar panels, this satellite has limited power and may need to stop some tasks.',
      capability: 'collect energy from sunlight'
    },
    {
      id: 'antenna', icon: '📡', name: 'Antenna',
      help: 'An antenna sends and receives information with Earth.',
      missing: 'Without an antenna, information may be collected but it cannot easily be sent back to Earth.',
      capability: 'communicate with Earth'
    },
    {
      id: 'camera', icon: '📷', name: 'Camera',
      help: 'A camera captures pictures of Earth from space.',
      missing: 'Without a camera, the satellite cannot take visual observations of Earth.',
      capability: 'capture pictures of Earth'
    },
    {
      id: 'battery', icon: '🔋', name: 'Battery',
      help: 'A battery stores energy so the satellite can work when it is in Earth’s shadow.',
      missing: 'Without a battery, the satellite may only work while sunlight is directly available.',
      capability: 'store energy for later'
    },
    {
      id: 'sensor', icon: '🌡️', name: 'Science sensor',
      help: 'A science sensor measures things such as temperature, clouds, or environmental conditions.',
      missing: 'Without a science sensor, the satellite cannot collect many measurement-based clues.',
      capability: 'measure scientific data'
    }
  ];

  const MISSION_PALETTES = [
    [[16, 24, 73], [42, 43, 119], [87, 39, 117]],
    [[17, 28, 78], [40, 75, 151], [88, 53, 137]],
    [[18, 42, 96], [34, 93, 157], [91, 52, 142]],
    [[12, 54, 111], [31, 95, 170], [74, 61, 153]],
    [[25, 39, 100], [63, 55, 151], [135, 48, 126]],
    [[17, 53, 91], [35, 112, 123], [81, 66, 150]],
    [[17, 45, 105], [44, 82, 168], [111, 51, 143]],
    [[32, 31, 96], [83, 49, 151], [151, 55, 126]],
    [[16, 24, 73], [52, 54, 146], [120, 49, 139]]
  ];

  const HINTS = {
    orbit: [
      'A satellite needs to move forward while Earth pulls it inward.',
      'If it is too slow, it falls. If it is too fast, it flies away.',
      'Choose the speed that keeps it going around Earth.'
    ],
    storm: [
      'Look for clouds that make a turning pattern.',
      'A storm often looks like a big swirl.',
      'Find the group of clouds that turns around a center.'
    ],
    trees: [
      'Count the green tree shapes in both pictures.',
      'Compare the number of trees in “last year” and “today.”',
      'There are fewer trees in the “today” picture.'
    ],
    temperature: [
      'Compare the readings from yesterday and today.',
      '24°C is warmer than 20°C.',
      'Look at how the number changed from 20 to 24.'
    ],
    communication: [
      'The message needs to travel from one town to the other.',
      'A satellite can pass a message between them.',
      'The satellite should be in the middle of the route.'
    ],
    challenge: [
      'Think about the mission that matches the question.',
      'Look for the answer that explains how a satellite helps.',
      'Use what you saw in the missions as your clue.'
    ]
  };

  const LEARNING_DIALOGUE = {
    gravityIntro: `Welcome back, Engineer! Before we begin our final challenge, let's learn something important about how satellites travel around Earth.

Have you ever wondered why satellites don't just float away into space or fall straight down to Earth?

The answer is gravity!`,
    gravityDefinition: `Gravity is a force that pulls objects toward each other.

Earth has gravity, which pulls objects toward its center. It is what keeps us on the ground instead of floating away!

Satellites experience Earth's gravity too. Even when they are high above us, Earth is still pulling on them.`,
    gravityOrbitLead: `So, if gravity pulls a satellite toward Earth, why doesn't it crash?

A satellite is also moving forward very quickly!`,
    gravityOrbitPath: `As the satellite moves forward, Earth's gravity keeps pulling it inward. This makes its path curve around Earth instead of traveling in a straight line.

Forward motion is the movement that carries a satellite ahead through space.

The satellite keeps moving forward while constantly falling around Earth. This curved path is called an orbit.`,
    gravityOrbitConclusion: 'Gravity and forward motion work together to keep a satellite traveling around our planet.',
    gravityCorrect: `That's right! Gravity pulls the satellite inward while its forward motion carries it around Earth.`,
    gravityIncorrect: `Not quite! Think about what pulls the satellite toward Earth and what keeps it moving forward.`,
    satelliteIntro: `Great job, Engineer! Now that we understand how satellites travel around Earth, let's look at what makes them work.

Satellites are more than just machines floating in space. They have special parts that help them collect information, communicate, and complete important jobs.

Let's explore what each part does!`,
    solarPanels: `Satellites need energy to power their equipment.

Solar panels collect energy from sunlight and turn it into electricity that the satellite can use.

But what happens when the satellite moves into Earth's shadow?`,
    battery: `That's where the battery comes in!

A battery stores electrical energy so the satellite can keep working when sunlight isn't reaching its solar panels.

Think of it like a rechargeable battery in a device you use at home!`,
    camera: `How can scientists see what is happening on Earth from space?

They use cameras on satellites!

A camera can capture pictures of Earth's surface, including clouds, storms, forests, and oceans.

These pictures help scientists observe changes on our planet.`,
    antenna: `But how do those pictures and messages get back to scientists?

Satellites use antennas to send and receive information!

An antenna helps a satellite communicate with stations on Earth. It can send pictures, measurements, and other important information.`,
    scienceSensorIntro: `Sometimes, scientists need more than pictures. They want to collect measurements!

That's where science sensors come in.`,
    scienceSensorConclusion: `These measurements help scientists understand our planet and how it changes.

For example, a temperature sensor can help scientists study how warm or cold different areas of Earth are.`,
    componentsReviewIntro: `Now you know what makes a satellite work!

Let's review:`,
    componentsReviewConclusion: `Each component has its own important job. Together, they help satellites explore, observe, and communicate!

You're becoming quite the satellite engineer! Are you ready to put your knowledge to the test?`
  };

  const LESSON_COMPONENTS = [
    { id: 'solar', label: 'Solar Panels', icon: '☀️', summary: 'Solar panels collect energy from sunlight.' },
    { id: 'battery', label: 'Battery', icon: '🔋', summary: 'Batteries store energy for later.' },
    { id: 'camera', label: 'Camera', icon: '📷', summary: 'Cameras take pictures of Earth.' },
    { id: 'antenna', label: 'Antenna', icon: '📡', summary: 'Antennas send and receive information.' },
    { id: 'sensor', label: 'Science Sensor', icon: '🌡️', summary: 'Science sensors collect measurements.' }
  ];
  const LESSON_PART_SETS = {
    all: new Set(LESSON_COMPONENTS.map(part => part.id)),
    solar: new Set(['solar']),
    battery: new Set(['battery']),
    camera: new Set(['camera']),
    antenna: new Set(['antenna']),
    sensor: new Set(['sensor'])
  };

  const FINAL_CHALLENGE = [
    {
      q: 'A satellite moves forward while Earth’s gravity pulls it inward. Which path is safest?',
      answers: ['A straight line away from Earth', 'A steady curved orbit', 'A path that stops in space'],
      correct: 1,
      wrong: [
        'A straight line would take the satellite away from Earth.',
        '',
        'A satellite cannot stop in space and remain around Earth.'
      ],
      explain: 'The satellite moves forward while Earth pulls it inward. Together, they make a curved orbit.'
    },
    {
      q: 'Which satellite tool would help scientists watch a hurricane?',
      answers: ['A camera that takes cloud pictures', 'A battery with no camera', 'A solar panel only'],
      correct: 0,
      wrong: [
        '',
        'A battery stores power, but it cannot take pictures of a storm.',
        'A solar panel gives power, but it cannot take pictures.'
      ],
      explain: 'A camera can take pictures of clouds and show how a storm is moving.'
    },
    {
      q: 'The satellite pictures show fewer trees today than last year. What is the best conclusion?',
      answers: ['The forest has more trees', 'The forest may have lost trees', 'The pictures show no change'],
      correct: 1,
      wrong: [
        'The pictures show fewer trees, not more.',
        '',
        'The pictures do show a change in the number of trees.'
      ],
      explain: 'Looking at pictures from different times helps scientists see changes on Earth.'
    },
    {
      q: 'Two towns are far apart. What should a communication satellite do?',
      answers: ['Stop the signal', 'Pass the message from one town to the other', 'Store the signal forever'],
      correct: 1,
      wrong: [
        'Stopping the signal means the towns cannot share the message.',
        '',
        'A satellite should pass the message now, not store it forever.'
      ],
      explain: 'A communication satellite passes a message from one place to another.'
    },
    {
      q: 'A satellite has a camera, antenna, and solar panels. Which plan gives it the best chance to help Earth?',
      answers: [
        'Take pictures, send them to Earth, and use sunlight for energy',
        'Take pictures but never send them',
        'Use sunlight but turn off the camera and antenna'
      ],
      correct: 0,
      wrong: [
        '',
        'Taking pictures is useful, but the pictures need to be sent to Earth.',
        'Solar panels give power, but the camera and antenna are also needed.'
      ],
      explain: 'A useful satellite needs tools to take pictures, send them, and use sunlight for power.'
    }
  ];

  const EXTRA_QUIZ = [
    {
      q: 'A satellite is passing through Earth’s shadow. Which component helps it keep working?',
      answers: ['A camera', 'A battery', 'A solar panel', 'A weather sensor'],
      correct: 1,
      wrong: [
        'A camera takes pictures, but it does not store power.',
        '',
        'Solar panels collect sunlight, but they cannot make power when the satellite is in shadow.',
        'A weather sensor measures information, but it does not store power.'
      ],
      explain: 'A battery stores energy for times when sunlight is not reaching the satellite.'
    },
    {
      q: 'Why do many satellites have large solar panels?',
      answers: ['To catch sunlight for power', 'To make the satellite heavier', 'To take pictures of stars', 'To make the satellite slow down'],
      correct: 0,
      wrong: [
        '',
        'Solar panels do not make a satellite heavier on purpose.',
        'A camera takes pictures; solar panels collect sunlight.',
        'Solar panels provide power and do not make a satellite slow down.'
      ],
      explain: 'Solar panels collect sunlight and turn it into power for the satellite.'
    },
    {
      q: 'A town needs to send a message across the ocean. Which satellite part helps?',
      answers: ['A battery', 'A camera', 'An antenna', 'A science sensor'],
      correct: 2,
      wrong: [
        'A battery stores power, but it does not send messages.',
        'A camera takes pictures, but it does not send messages.',
        '',
        'A science sensor collects measurements, but it does not send messages.'
      ],
      explain: 'An antenna sends and receives messages between Earth and the satellite.'
    },
    {
      q: 'A satellite is moving forward while Earth pulls it inward. What happens?',
      answers: ['It falls straight down', 'It stays in a curved orbit', 'It stops in the sky', 'It turns into a star'],
      correct: 1,
      wrong: [
        'A satellite needs forward motion, so it does not simply fall straight down.',
        '',
        'A satellite keeps moving; it does not stop in the sky.',
        'A satellite is a machine, not a star.'
      ],
      explain: 'Forward motion and Earth’s pull work together to keep the satellite curving around Earth.'
    },
    {
      q: 'Scientists want to compare how a forest changes over several years. Which tool helps most?',
      answers: ['A camera that takes Earth pictures', 'A battery only', 'An antenna only', 'A solar panel only'],
      correct: 0,
      wrong: [
        '',
        'A battery stores power, but it cannot show how the forest changed.',
        'An antenna sends information, but it cannot take the pictures.',
        'A solar panel provides power, but it cannot take pictures.'
      ],
      explain: 'A camera can take pictures at different times so scientists can compare them.'
    },
    {
      q: 'A weather satellite sees a large cloud swirl. What might it be?',
      answers: ['A calm lake', 'A storm', 'A mountain', 'A city'],
      correct: 1,
      wrong: [
        'A calm lake does not make a large turning cloud pattern.',
        '',
        'A mountain is land, not a turning cloud pattern.',
        'A city is on the ground and does not make a cloud swirl.'
      ],
      explain: 'A large turning cloud pattern can be a clue that a storm is forming.'
    },
    {
      q: 'A satellite has a camera and antenna, but no solar panels. What is the likely problem?',
      answers: ['It cannot take any pictures', 'It may run out of power', 'It will orbit too fast', 'It cannot send any messages'],
      correct: 1,
      wrong: [
        'A camera is included, so the satellite can still take pictures.',
        '',
        'The missing solar panels affect power, not the satellite’s speed.',
        'An antenna is included, so it can still send messages.'
      ],
      explain: 'Without solar panels, the satellite has fewer ways to collect new power.'
    },
    {
      q: 'Why might a satellite use a science sensor instead of only a camera?',
      answers: ['A sensor measures things such as temperature', 'A sensor makes the satellite invisible', 'A sensor replaces Earth’s gravity', 'A sensor is a type of battery'],
      correct: 0,
      wrong: [
        '',
        'A sensor collects information; it cannot make a satellite invisible.',
        'Earth’s gravity keeps the satellite in orbit; a sensor does not replace it.',
        'A sensor measures information, while a battery stores power.'
      ],
      explain: 'A science sensor can measure temperature, clouds, or other conditions that a picture may not show.'
    },
    {
      q: 'A satellite is too high above Earth. Which problem could happen?',
      answers: ['Its messages may become weak', 'Its solar panels stop working forever', 'Earth’s gravity disappears', 'It becomes a weather sensor'],
      correct: 0,
      wrong: [
        '',
        'A high orbit does not permanently stop solar panels from working.',
        'Earth’s gravity still pulls on a satellite in a high orbit.',
        'Changing height does not turn a satellite into a weather sensor.'
      ],
      explain: 'A very high satellite has a longer distance for its message to travel, so the signal can become weak.'
    },
    {
      q: 'Which plan gives a satellite the best chance to help Earth?',
      answers: ['Use a camera, antenna, and solar panels', 'Use only a battery', 'Use only a camera', 'Use only a solar panel'],
      correct: 0,
      wrong: [
        '',
        'A battery stores power, but it cannot take or send pictures.',
        'A camera can take pictures, but it cannot send them without an antenna.',
        'A solar panel provides power, but it cannot take or send pictures.'
      ],
      explain: 'A camera collects pictures, an antenna sends them, and solar panels provide power.'
    }
  ];

  function setGuide(message) {
    guide.textContent = message;
  }

  function say(message, isError = false) {
    feedback.textContent = message;
    feedback.classList.toggle('error', isError);
  }

  function markChoiceFeedback(choice, isCorrect, message) {
    choice.classList.add(isCorrect ? 'correct' : 'wrong');
    say(message, !isCorrect);
    if (isCorrect && state.screen !== 'extraQuiz' && choice.dataset.pointsAwarded !== 'true') {
      choice.dataset.pointsAwarded = 'true';
      awardMainPoints();
    }
  }

  function handleAnswerSelection(grid, choice, isCorrect, message, onCorrect, retryAttempt, onWrong, retryActionAppender = appendOutcomeAction) {
    if (choice.disabled) return;
    [...grid.children].forEach(node => { node.disabled = true; });
    markChoiceFeedback(choice, isCorrect, message);
    if (isCorrect) {
      onCorrect?.();
    } else {
      onWrong?.();
      if (retryAttempt) {
        retryActionAppender('TRY THIS QUESTION AGAIN', () => {
          content.replaceChildren();
          clearFeedback();
          retryAttempt();
        });
      }
    }
  }

  function awardMainPoints() {
    state.points += 10;
    scoreText.textContent = `${state.points} points`;
    state.backgroundStageTarget = Math.min(3, state.points / 30);
    pointReward.textContent = '+10 points! Great discovery!';
    pointReward.classList.remove('show');
    void pointReward.offsetWidth;
    pointReward.classList.add('show');
    window.clearTimeout(state.rewardTimeout);
    state.rewardTimeout = window.setTimeout(() => pointReward.classList.remove('show'), 1500);
    playTone(780);
  }

  function clearFeedback() {
    say('');
  }

  function updateProgress() {
    const count = Math.max(0, Math.min(7, state.mission));
    progressText.textContent = `Mission ${count} of 7`;
    progressFill.style.width = `${(count / 7) * 100}%`;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(label, action, primary = true) {
    const node = element('button', primary ? 'primary' : 'secondary', label);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function heading(kicker, title, description) {
    const wrap = element('div');
    wrap.append(element('p', 'eyebrow', kicker), element('h1', '', title), element('p', 'intro', description));
    return wrap;
  }

  function show(screen, record = true) {
    if (record && state.screen !== screen) {
      state.history.push(state.screen);
    }
    state.screen = screen;
    if (screen !== 'build') {
      state.attachedPart = null;
      state.attachStart = 0;
    }
    if (screen !== 'launch') state.launching = false;
    state.sceneStart = performance.now();
    state.hintIndex = 0;
    if (guideRow.parentElement === content) {
      content.parentNode.insertBefore(guideRow, content);
    }
    content.replaceChildren();
    clearFeedback();
    content.classList.remove('screen-enter');
    void content.offsetWidth;
    content.classList.add('screen-enter');

    switch (screen) {
      case 'home': renderHome(); break;
      case 'build': renderBuild(); break;
      case 'launch': renderLaunch(); break;
      case 'orbit': renderOrbit(); break;
      case 'storm': renderStorm(); break;
      case 'trees': renderTrees(); break;
      case 'communication': renderCommunication(); break;
      case 'gravityLesson': renderGravityLesson(); break;
      case 'satelliteLesson': renderSatelliteLesson(); break;
      case 'challenge': renderChallenge(); break;
      case 'complete': renderComplete(); break;
      case 'extraQuiz': renderExtraQuiz(); break;
      default: renderHome();
    }
    if (screen === 'gravityLesson' || screen === 'satelliteLesson') {
      content.insertBefore(guideRow, content.children[1] || null);
    }
    setMissionPalette(state.mission);
    updateProgress();
  }

  function setMissionPalette(mission) {
    const palette = MISSION_PALETTES[Math.max(0, Math.min(MISSION_PALETTES.length - 1, mission))];
    state.gradientTarget = palette[0].slice();
    state.gradientTargetSecondary = palette[1].slice();
    state.gradientTargetAccent = palette[2].slice();
  }

  function goBack() {
    if (state.returnScreen) {
      const target = state.returnScreen;
      state.returnScreen = null;
      show(target, false);
      return;
    }
    const previous = state.history.pop();
    show(previous || 'home', false);
  }

  function appendNavigation() {
    content.querySelector('.navigation-row')?.remove();
    const row = element('div', 'button-row navigation-row');
    row.append(button('← BACK', goBack, false));
    row.append(button('RESTART THIS MISSION', () => {
      state.launching = false;
      show(state.screen, false);
    }, false));

    if (state.screen === 'build' && state.returnScreen) {
      row.append(button('BACK TO MY MISSION →', () => {
        const target = state.returnScreen;
        state.returnScreen = null;
        show(target, false);
      }));
    } else if (state.screen !== 'build') {
      row.append(button('REDESIGN SATELLITE', () => {
        state.returnScreen = state.screen;
        show('build', false);
      }, false));
    }
    content.append(row);
  }

  function appendOutcomeAction(label, action) {
    content.querySelector('.outcome-action')?.remove();
    content.querySelector('.navigation-row')?.remove();
    const wrapper = element('div', 'outcome-action');
    wrapper.append(button(label, action));
    content.append(wrapper);
    appendNavigation();
  }

  function clearOutcomeAction() {
    content.querySelector('.outcome-action')?.remove();
  }

  function addComponentInMission(partId, resume) {
    const part = PARTS.find(item => item.id === partId);
    if (!part) return;
    state.parts.add(partId);
    state.attachedPart = partId;
    state.attachStart = performance.now();
    content.replaceChildren();
    clearFeedback();
    resume();
    say(`${part.icon} ${part.name} added! ${part.help}`);
    playTone(620);
  }

  function renderHome() {
    state.mission = 0;
    setGuide('Welcome, Engineer! Earth needs your help. Build a satellite and complete six science missions.');
    content.append(
      heading('YOUR SPACE ADVENTURE STARTS HERE', 'Ready, Junior Engineer?', 'Build a satellite, launch it, and solve missions about orbit, storms, forests, and communication.')
    );
    const row = element('div', 'button-row');
    row.append(button("LET'S GO! 🚀", () => {
      state.mission = 1;
      show('build');
    }));
    row.append(button('EXTRA CHALLENGE ★', () => {
      state.quizIndex = 0;
      state.quizScore = 0;
      show('extraQuiz');
    }, false));
    content.append(row);
  }

  function renderBuild() {
    state.mission = 1;
    setGuide('You are the engineer! Choose any components. Tap one to attach or remove it, or drag it onto the satellite.');
    content.append(
      heading('LEVEL 1 • DESIGN', 'Build your satellite!', 'Choose the parts you want. Every design has strengths and limitations.')
    );

    const board = element('div', 'build-board');
    const leftTray = element('div', 'component-tray');
    const rightTray = element('div', 'component-tray');
    const satellite = element('div', 'satellite-build');
    satellite.id = 'satelliteDrop';
    satellite.setAttribute('aria-label', 'Satellite build area');
    const buildCanvas = element('canvas', 'satellite-canvas');
    buildCanvas.id = 'buildCanvas';
    buildCanvas.width = 230;
    buildCanvas.height = 180;
    buildCanvas.setAttribute('aria-label', 'Your customized satellite');
    satellite.append(buildCanvas, element('div', 'slot-label', 'YOUR SATELLITE'));
    state.buildCanvas = buildCanvas;
    state.buildCtx = buildCanvas.getContext('2d');

    PARTS.forEach((part, index) => {
      const card = createPartCard(part);
      (index % 2 === 0 ? leftTray : rightTray).append(card);
    });

    board.append(leftTray, satellite, rightTray);
    content.append(board);

    const progress = element('p', 'build-progress', `${state.parts.size} component${state.parts.size === 1 ? '' : 's'} selected`);
    content.append(progress);

    const row = element('div', 'button-row');
    row.append(button(state.buildReviewed ? 'UPDATE MY DESIGN' : 'FINISH MY DESIGN', () => {
      state.buildReviewed = true;
      show('build');
      say('Your design is ready to review. You can still change any component.');
    }, false));
    row.append(button('LAUNCH MY DESIGN →', () => {
      state.mission = 2;
      show('launch');
    }));
    content.append(row);

    if (state.buildReviewed) {
      content.append(createDesignReport());
    }
    appendNavigation();
  }

  function createDesignReport() {
    const report = element('div', 'design-report');
    report.append(element('h2', '', 'Your satellite’s design report'));

    const selected = PARTS.filter(part => state.parts.has(part.id));
    const missing = PARTS.filter(part => !state.parts.has(part.id));

    if (selected.length === 0) {
      report.append(element('p', 'report-text', 'You chose a very simple satellite with no components. It is a good starting point, but it cannot collect, store, or send much information.'));
    } else {
      report.append(element('p', 'report-text', `Your satellite can ${selected.map(part => part.capability).join(', ')}.`));
    }

    if (missing.length > 0) {
      const limits = element('div', 'report-limits');
      limits.append(element('strong', '', 'Design limitations'));
      missing.forEach(part => {
        const item = element('p', 'report-item');
        item.textContent = `${part.icon} ${part.missing}`;
        limits.append(item);
      });
      report.append(limits);
    }

    report.append(element('p', 'report-tip', 'Want to experiment? Tap an attached component to remove it, or add a new one. Your report will change with your design.'));
    return report;
  }

  function createPartCard(part) {
    const attached = state.parts.has(part.id);
    const card = element('button', `part-card${attached ? ' attached' : ''}`);
    card.type = 'button';
    card.dataset.part = part.id;
    card.draggable = false;
    card.innerHTML = `<span class="part-icon">${part.icon}</span><strong>${part.name}</strong><small>${attached ? 'Attached • tap to remove' : 'Tap or drag me'}</small>`;
    card.addEventListener('click', () => {
      if (card.dataset.suppressClick === 'true') return;
      if (state.parts.has(part.id)) removePart(part.id);
      else attachPart(part.id);
    });
    setupPointerDrag(card, part.id);
    return card;
  }

  function setupPointerDrag(card, partId) {
    let startX = 0;
    let startY = 0;
    let dragging = false;
    let ghost = null;

    card.addEventListener('pointerdown', event => {
      if (state.parts.has(partId)) return;
      startX = event.clientX;
      startY = event.clientY;
      dragging = false;
      card.setPointerCapture(event.pointerId);
    });

    card.addEventListener('pointermove', event => {
      if (!card.hasPointerCapture(event.pointerId)) return;
      const distance = Math.hypot(event.clientX - startX, event.clientY - startY);
      if (!dragging && distance > 7) {
        dragging = true;
        card.classList.add('dragging');
        ghost = element('div', 'drag-ghost', card.querySelector('.part-icon').textContent);
        document.body.append(ghost);
      }
      if (dragging) {
        event.preventDefault();
        ghost.style.transform = `translate(${event.clientX - 24}px, ${event.clientY - 24}px)`;
        const target = document.elementFromPoint(event.clientX, event.clientY);
        document.getElementById('satelliteDrop')?.classList.toggle('drop-target', Boolean(target?.closest('#satelliteDrop')));
      }
    });

    card.addEventListener('pointerup', event => {
      if (!card.hasPointerCapture(event.pointerId)) return;
      card.releasePointerCapture(event.pointerId);
      const target = document.elementFromPoint(event.clientX, event.clientY);
      if (dragging) {
        card.dataset.suppressClick = 'true';
        window.setTimeout(() => { card.dataset.suppressClick = 'false'; }, 0);
        if (target?.closest('#satelliteDrop')) attachPart(partId);
      }
      cleanupDrag();
    });

    card.addEventListener('pointercancel', cleanupDrag);

    function cleanupDrag() {
      card.classList.remove('dragging');
      ghost?.remove();
      ghost = null;
      dragging = false;
      document.getElementById('satelliteDrop')?.classList.remove('drop-target');
    }
  }

  function attachPart(id) {
    const part = PARTS.find(item => item.id === id);
    if (!part || state.parts.has(id)) return;
    state.parts.add(id);
    state.attachedPart = id;
    state.attachStart = performance.now();
    show('build');
    say(`${part.icon} ${part.name} attached! ${part.help}`);
    playTone(620);
  }

  function removePart(id) {
    const part = PARTS.find(item => item.id === id);
    if (!part || !state.parts.has(id)) return;
    state.parts.delete(id);
    state.attachedPart = null;
    state.attachStart = 0;
    show('build');
    say(`${part.icon} ${part.name} removed. ${part.missing}`);
    playTone(420);
  }

  function renderLaunch() {
    state.mission = 2;
    setGuide('All systems are ready! Press launch and watch your satellite rise.');
    content.append(heading('LEVEL 2 • LAUNCH', 'Ready for launch?', 'Your satellite is built. Send it toward orbit.'));
    if (!state.parts.has('solar')) {
      content.append(createEquipmentNotice('⚡ Limited power', 'This design has no solar panels. Its energy may run out during the mission.', 'limitation'));
    }
    if (!state.parts.has('battery')) {
      content.append(createEquipmentNotice('🔋 Short operating time', 'This design has no battery, so it may stop working when sunlight is unavailable.', 'limitation'));
    }
    const missingPartsRow = element('div', 'button-row');
    if (!state.parts.has('solar')) {
      missingPartsRow.append(button('ADD SOLAR PANELS NOW', () => addComponentInMission('solar', renderLaunch)));
    }
    if (!state.parts.has('battery')) {
      missingPartsRow.append(button('ADD BATTERY NOW', () => addComponentInMission('battery', renderLaunch)));
    }
    if (missingPartsRow.childElementCount > 0) content.append(missingPartsRow);
    const row = element('div', 'button-row');
    const launchButton = button('🚀 3… 2… 1… LAUNCH!', () => {
      if (state.launching) return;
      state.launching = true;
      state.launchStart = performance.now();
      launchButton.disabled = true;
      setGuide('Launch! Watch your satellite leave Earth and begin its orbit.');
      say('The satellite is leaving Earth!');
      playTone(740);
    });
    row.append(launchButton);
    content.append(row);
    appendNavigation();
  }

  function createEquipmentNotice(title, text, type = 'info') {
    const notice = element('div', `equipment-notice ${type}`);
    notice.append(element('strong', '', title), element('p', '', text));
    return notice;
  }

  function renderOrbit() {
    state.mission = 3;
    if (state.orbitStep !== 1) state.orbitStep = 0;
    state.orbitOutcome = null;
    state.orbitFailureStart = 0;
    state.orbitFailurePrompted = false;
    if (state.orbitStep === 1) {
      setGuide('Try another height for your satellite. Choose the path that keeps it safe.');
      renderOrbitHeightStep();
      return;
    }
    setGuide('Earth’s gravity pulls inward while the satellite moves forward. Find the speed that keeps it in orbit.');
    content.append(heading('LEVEL 3 • ORBIT', 'Find the right path!', 'Step 1: Choose the speed that keeps the satellite around Earth.'));
    renderOrbitChoices();
  }

  function renderOrbitChoices() {
    const old = content.querySelector('.choice-grid');
    old?.remove();
    const grid = element('div', 'choice-grid');
    ['🐌 SLOW', '👍 NORMAL', '⚡ FAST'].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option.split(' ')[0]}</span>${option.slice(2)}`;
      choice.addEventListener('click', () => {
        const isCorrect = index === 1;
        const message = isCorrect
          ? 'Good choice! The satellite kept a steady curved path around Earth. A steady speed keeps it in orbit.'
          : `Good try! ${index === 0 ? 'Moving too slowly lets Earth pull the satellite down.' : 'Moving too fast can make the satellite fly away.'} A steady speed keeps it going around Earth.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          state.orbitStep = 1;
          setGuide('Now experiment with the satellite’s height and see what happens.');
          renderOrbitHeightStep();
          playTone(660);
        }, null, () => renderOrbitFailure(index === 0 ? 'tooSlow' : 'tooFast'));
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('orbit'));
    appendNavigation();
  }

  function renderOrbitFailure(outcome) {
    const failures = {
      tooSlow: {
        kicker: 'TOO SLOW • FALLING',
        title: 'Gravity is pulling the satellite down!',
        description: 'Watch what happens when the satellite moves too slowly for Earth’s gravity.',
        notice: 'The satellite is falling toward Earth because it does not have enough forward speed.',
        guide: 'The satellite is losing its curved path and falling toward Earth.',
        explanation: 'A satellite cannot move too slowly and stay in orbit. Gravity pulls it down when there is not enough forward motion.',
        result: 'The satellite fell toward Earth because it was moving too slowly.'
      },
      tooFast: {
        kicker: 'TOO FAST • ESCAPE',
        title: 'The satellite is speeding away!',
        description: 'Watch what happens when the satellite moves faster than Earth’s gravity.',
        notice: 'The satellite is leaving its orbit. Earth’s gravity cannot pull it into a curve quickly enough.',
        guide: 'Watch the satellite fly away from Earth. It is moving too fast to stay in orbit.',
        explanation: 'A satellite cannot go too fast and stay in orbit. At escape speed, gravity cannot bend its path enough to keep it around Earth.',
        result: 'The satellite escaped! Restart the orbit mission and try a safer speed.'
      }
    };
    const failure = failures[outcome];
    state.orbitOutcome = outcome;
    state.orbitFailureStart = performance.now();
    state.orbitFailurePrompted = false;
    content.querySelector('.choice-grid')?.remove();
    content.querySelector('.hint-row')?.remove();
    content.querySelector('.navigation-row')?.remove();
    content.append(heading(failure.kicker, failure.title, failure.description));
    content.append(createEquipmentNotice('⚡ Inefficient speed', failure.notice, 'limitation'));
    setGuide(failure.guide);
    say(failure.result, true);
    playTone(520);
  }

  function renderOrbitRestartPrompt() {
    if (state.orbitFailurePrompted || !state.orbitOutcome) return;
    state.orbitFailurePrompted = true;
    const explanations = {
      tooSlow: 'If the satellite moves too slowly, Earth pulls it down. It needs enough forward speed to keep going around Earth.',
      tooFast: 'If the satellite moves too fast, it can fly away. Earth cannot pull it into a curved path.',
      lower: 'A low orbit has thick air. The air pushes on the satellite and slows it down.',
      veryLow: 'A very low orbit is too close to mountains and the ground. The satellite needs more space above Earth.',
      tooHigh: 'A very high orbit makes messages travel a long way. The signal becomes weak and needs more power.'
    };
    setGuide(explanations[state.orbitOutcome]);
    say('The orbit experiment finished. Restart the mission and try a safer speed or height.');
    const row = element('div', 'button-row');
    row.append(button('RESTART ORBIT MISSION', () => {
      if (['lower', 'veryLow', 'tooHigh'].includes(state.orbitOutcome)) {
        state.orbitOutcome = null;
        state.orbitFailureStart = 0;
        state.orbitFailurePrompted = false;
        state.orbitStep = 1;
        show('orbit', false);
      } else {
        show('orbit', false);
      }
    }));
    content.append(row);
  }

  function renderOrbitHeightStep() {
    content.querySelector('.choice-grid')?.remove();
    content.querySelector('.hint-row')?.remove();
    content.querySelector('.navigation-row')?.remove();
    content.append(heading('STEP 2 • ORBIT HEIGHT', 'Which orbit is safest?', 'The satellite is too close to thick air. Choose the better path.'));
    const grid = element('div', 'choice-grid');
    ['🌫️ LOWER', '🛰️ HIGHER', '🌋 VERY LOW', '🚀 TOO HIGH'].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option.split(' ')[0]}</span>${option.slice(2)}`;
      choice.addEventListener('click', () => {
        const isCorrect = index === 1;
        const reasons = [
          'A lower orbit moves through thick air, which slows the satellite down.',
          '',
          'A very low orbit is too close to mountains and the ground.',
          'A very high orbit makes messages travel far and become weak.'
        ];
        const message = isCorrect
          ? 'Good choice! The higher orbit stayed above most air and kept moving smoothly.'
          : `Good try! ${reasons[index]} An orbit above most air keeps the satellite moving smoothly.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          setGuide('Your orbit experiment is complete. Continue to the weather mission.');
          appendOutcomeAction('WEATHER MISSION →', () => {
            state.mission = 4;
            show('storm');
          });
          playTone(660);
        }, null, () => {
          const outcome = index === 0 ? 'lower' : index === 2 ? 'veryLow' : 'tooHigh';
          renderOrbitHeightFailure(outcome);
        });
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('orbit'));
    appendNavigation();
  }

  function renderOrbitHeightFailure(outcome) {
    const failures = {
      lower: {
        kicker: 'LOWER ORBIT • AIR DRAG',
        title: 'The satellite is slowing down!',
        description: 'Watch how thick air makes a low satellite work less efficiently.',
        notice: 'The satellite is moving through thick air. The air slows it down and pulls it closer to Earth.',
        guide: 'The low satellite is losing speed because the air pushes against it.',
        result: 'The satellite slowed down in the thick air.'
      },
      veryLow: {
        kicker: 'VERY LOW • SURFACE DANGER',
        title: 'The satellite is too close to Earth!',
        description: 'Watch what happens when a satellite flies too close to mountains.',
        notice: 'A very low orbit leaves too little space between the satellite and the ground.',
        guide: 'The satellite is approaching the surface. A very low orbit can be unsafe.',
        result: 'The satellite came too close to the surface.'
      },
      tooHigh: {
        kicker: 'TOO HIGH • WEAK SIGNAL',
        title: 'The satellite is too far from Earth!',
        description: 'Watch how a very high orbit makes communication harder.',
        notice: 'The satellite is so far away that its messages become weak and need more power.',
        guide: 'The satellite is climbing higher. Its signal has to travel a much longer distance.',
        result: 'The satellite moved too high and its communication became weak.'
      }
    };
    const failure = failures[outcome];
    state.orbitOutcome = outcome;
    state.orbitFailureStart = performance.now();
    state.orbitFailurePrompted = false;
    content.querySelector('.choice-grid')?.remove();
    content.querySelector('.hint-row')?.remove();
    content.querySelector('.navigation-row')?.remove();
    content.append(heading(failure.kicker, failure.title, failure.description));
    content.append(createEquipmentNotice('🛰️ Inefficient height', failure.notice, 'limitation'));
    setGuide(failure.guide);
    say(failure.result, true);
    playTone(520);
  }

  function renderStorm() {
    state.mission = 4;
    state.stormStep = 0;
    if (!state.parts.has('camera')) {
      renderStormWithoutCamera();
      return;
    }
    setGuide('Weather satellites look for clues in the clouds. Find the clue that can show a storm.');
    content.append(heading('LEVEL 4 • STORM SPOTTER', 'Spot the storm clue!', 'Which clue helps a weather satellite find a storm?'));
    const grid = element('div', 'choice-grid');
    [['🌀', 'Turning clouds'], ['⭐', 'A bright star'], ['🌊', 'A calm ocean']].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const outcomes = [
          'Turning clouds can make a swirl. That is a clue that a storm may be nearby.',
          'A bright star is far away. It does not show where a storm is.',
          'A calm ocean does not show the turning cloud pattern of a storm.'
        ];
        const isCorrect = index === 0;
        const message = isCorrect
          ? `Good choice! ${outcomes[index]}`
          : `Good try! ${outcomes[index]} A storm often looks like clouds turning in a swirl.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          state.stormStep = 1;
          renderStormDecision();
          playTone(660);
        }, renderStorm);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('storm'));
    appendNavigation();
  }

  function renderStormWithoutCamera() {
    setGuide('Your satellite has no camera, so it cannot take the cloud pictures needed for this weather task.');
    content.append(heading('LEVEL 4 • WEATHER LIMIT', 'No camera picture available', 'Your design cannot make a visual storm observation. Choose the best learning response.'));
    content.append(createEquipmentNotice('📷 Camera missing', 'A camera is needed to capture cloud pictures. Without one, the satellite cannot visually identify the storm.', 'limitation'));
    const grid = element('div', 'choice-grid');
    [
      ['📄', 'Use a weather report from another source'],
      ['➕', 'Add a camera now'],
      ['➡️', 'Continue without a camera']
    ].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const feedback = [
          'Good choice! A weather report can give useful storm information when a camera is missing.',
          'Good choice! A camera takes cloud pictures. Add it now before moving on.',
          'Good try! Without a camera, the satellite cannot take cloud pictures. You can continue with another information source.'
        ];
        const isCorrect = index !== 2;
        handleAnswerSelection(grid, choice, isCorrect, feedback[index], () => {
          if (index === 1) {
            appendOutcomeAction('ADD CAMERA NOW', () => addComponentInMission('camera', renderStorm));
          } else {
            renderStormDecision();
          }
          playTone(660);
        }, renderStormWithoutCamera);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('storm'));
    appendNavigation();
  }

  function renderStormDecision() {
    content.replaceChildren();
    setGuide('The storm is moving toward a town. How can the satellite send a warning back to Earth?');
    content.append(heading(
      'STEP 2 • WEATHER WARNING',
      'Help the town prepare',
      'The storm is moving toward a town. Our satellite needs to send a warning back to Earth.'
    ));
    content.append(element('p', 'intro', 'Which component allows a satellite to communicate with people on the ground?'));
    const grid = element('div', 'choice-grid');
    const options = [
      ['📷', 'Camera'],
      ['📡', 'Antenna'],
      ['🌡️', 'Science sensor'],
      ['☀️', 'Solar panel']
    ];
    const explanations = [
      'A camera takes pictures, but it does not send messages.',
      '',
      'A science sensor measures things, but it does not send messages.',
      'A solar panel collects sunlight for power, but it does not send messages.'
    ];
    options.forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const isCorrect = index === 1;
        const message = isCorrect
          ? 'Good choice! An antenna allows satellites to send and receive information.'
          : `Good try! ${explanations[index]} An antenna allows satellites to send messages to people on the ground.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          content.replaceChildren();
          setGuide('An antenna allows satellites to send and receive information.');
          content.append(heading(
            'STEP 2 • WEATHER WARNING',
            'The antenna sends messages',
            'An antenna allows satellites to send and receive information.'
          ));
          const row = element('div', 'button-row');
          if (state.parts.has('antenna')) {
            content.append(element('p', 'intro', 'Your satellite has an antenna. Now use it to warn the town.'));
            row.append(button('SEND THE WEATHER WARNING →', renderStormWarningActivity));
          } else {
            content.append(element('p', 'intro', 'Add an antenna to your satellite before sending the warning.'));
            row.append(button('ADD ANTENNA NOW', () => addComponentInMission('antenna', renderStormWarningActivity)));
          }
          content.append(row);
          appendNavigation();
          playTone(660);
        }, renderStormDecision);
      });
      grid.append(choice);
    });
    content.append(grid);
    appendNavigation();
  }

  function renderStormWarningActivity() {
    content.replaceChildren();
    setGuide('The storm is moving toward a town. Use the satellite to send a warning.');
    content.append(heading(
      'STEP 3 • WEATHER WARNING',
      'Trouble is brewing in Earth!',
      'The storm is moving toward a town. Choose the best action.'
    ));
    const grid = element('div', 'choice-grid');
    const options = [
      ['📡', 'Send a warning to the town'],
      ['🌙', 'Wait until tomorrow'],
      ['🎈', 'Send a balloon to watch']
    ];
    const wrongReasons = [
      '',
      'Waiting until tomorrow gives the storm more time to arrive before people get a warning.',
      'A balloon can watch the storm, but it does not send the warning to the town.'
    ];
    options.forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const isCorrect = index === 0;
        const message = isCorrect
          ? 'Good choice! You sent the warning. The antenna carried it to the town, giving people time to prepare.'
          : `Good try! ${wrongReasons[index]} Sending a warning early gives people time to prepare.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          setGuide('The action happened. Continue to see how the next mission responds to your design.');
          appendOutcomeAction('EARTH DETECTIVE →', () => {
            state.mission = 5;
            show('trees');
          });
          playTone(660);
        }, renderStormWarningActivity);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('storm'));
    appendNavigation();
  }

  function renderTrees() {
    state.mission = 5;
    state.treesStep = 0;
    if (!state.parts.has('sensor')) {
      renderTreesWithoutSensor();
      return;
    }
    setGuide('Your science sensor measured temperature over time. Read the measurements and decide what changed.');
    content.append(heading('LEVEL 5 • EARTH DETECTIVE', 'Read the sensor!', 'Step 1: The temperature readings were 20°C last year and 24°C today.'));
    const grid = element('div', 'choice-grid');
    [
      ['🌡️', 'The temperature rose'],
      ['❄️', 'The temperature fell'],
      ['➡️', 'The temperature stayed the same']
    ].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const outcomes = [
          'The sensor readings show 20°C last year and 24°C today. The temperature rose.',
          'You said the temperature fell, but the readings moved from 20°C to 24°C. The temperature actually rose.',
          'You said the temperature stayed the same, but the readings changed from 20°C to 24°C.'
        ];
        const wrongReasons = [
          '',
          'The readings moved from 20°C to 24°C, so the temperature did not fall.',
          'The readings changed, so the temperature did not stay the same.'
        ];
        const isCorrect = index === 0;
        const message = isCorrect
          ? `Good choice! ${outcomes[index]}`
          : `Good try! ${wrongReasons[index]} 24°C is warmer than 20°C.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          renderTreesComparison();
          playTone(660);
        }, renderTrees);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('temperature'));
    appendNavigation();
  }

  function renderTreesWithoutSensor() {
    setGuide('Scientists want to find out how warm different places on Earth are. Which satellite part can measure temperature?');
    content.append(heading(
      'LEVEL 5 • EARTH DETECTIVE',
      'Measure Earth’s temperature',
      'Scientists want to find out how warm different places on Earth are.'
    ));
    content.append(element('p', 'intro', 'Which component should we use to measure temperature?'));

    const choices = [
      ['📷', 'Camera'],
      ['📡', 'Antenna'],
      ['🌡️', 'Science sensor'],
      ['☀️', 'Solar panel']
    ];
    const explanations = [
      'A camera takes pictures, but it does not measure temperature.',
      'An antenna sends and receives messages, but it does not measure temperature.',
      '',
      'A solar panel collects sunlight for power, but it does not measure temperature.'
    ];
    const grid = element('div', 'choice-grid');
    choices.forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const isCorrect = index === 2;
        const message = isCorrect
          ? 'Good choice! A science sensor collects information about Earth, such as temperature.'
          : `Good try! ${explanations[index]} A science sensor is made to collect measurements.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          content.replaceChildren();
          setGuide('Science sensors collect information about Earth, such as temperature.');
          content.append(heading(
            'LEVEL 5 • EARTH DETECTIVE',
            'Science sensors measure temperature',
            'A science sensor collects information about Earth, such as how warm a place is.'
          ));
          content.append(element('p', 'intro', 'Add a science sensor to your satellite to take the temperature readings.'));
          const row = element('div', 'button-row');
          row.append(button('ADD SCIENCE SENSOR NOW', () => addComponentInMission('sensor', renderTrees)));
          content.append(row);
          appendNavigation();
          playTone(660);
        }, renderTreesWithoutSensor);
      });
      grid.append(choice);
    });
    content.append(grid);
    appendNavigation();
  }

  function renderTreesComparison() {
    content.replaceChildren();
    setGuide('Scientists compare satellite pictures from different times to see what changed.');
    content.append(heading('LEVEL 5 • EARTH DETECTIVE', 'What changed?', 'Step 1: Compare the two pictures.'));
    const compare = element('div', 'comparison-grid');
    if (state.parts.has('camera')) {
      compare.innerHTML = '<div class="picture-card"><strong>LAST YEAR</strong><div>🌳 🌳 🌳 🌳<br>🌳 🌳 🌳 🌳<br>🌳 🌳 🌳 🌳</div></div><div class="picture-card"><strong>TODAY</strong><div>🌳 ⬜ ⬜ ⬜<br>🌳 ⬜ ⬜ ⬜<br>🌳 🌳 ⬜ ⬜</div></div>';
    } else {
      compare.innerHTML = '<div class="picture-card"><strong>EARTH REPORT • LAST YEAR</strong><div>12 trees</div></div><div class="picture-card"><strong>EARTH REPORT • TODAY</strong><div>5 trees</div></div>';
      compare.append(createEquipmentNotice('📷 Camera missing', 'You cannot see new pictures, but an Earth report gives the same evidence.', 'limitation'));
    }
    content.append(compare);
    const grid = element('div', 'choice-grid');
    [['🌳', 'More trees'], ['🪵', 'Fewer trees'], ['🌊', 'More water']].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const outcomes = [
          'You concluded there are more trees. The pictures show fewer trees today.',
          'You concluded there are fewer trees. The pictures show that change.',
          'You concluded there is more water. The pictures mainly show a change in trees.'
        ];
        const wrongReasons = [
          'The pictures show fewer trees today, not more.',
          '',
          'The pictures show a change in trees, not a change in water.'
        ];
        const isCorrect = index === 1;
        const message = isCorrect
          ? `Good choice! ${outcomes[index]}`
          : `Good try! ${wrongReasons[index]} Compare the tree shapes in both pictures.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          renderTreesDecision();
          playTone(660);
        }, renderTreesComparison);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('trees'));
    appendNavigation();
  }

  function renderTreesDecision() {
    content.querySelector('.choice-grid')?.remove();
    content.querySelector('.comparison-grid')?.remove();
    content.querySelector('.hint-row')?.remove();
    content.querySelector('.navigation-row')?.remove();
    content.append(heading('STEP 2 • PLAN A HELPING ACTION', 'What should scientists do?', 'The forest has fewer trees. Choose the best evidence-based plan.'));
    const grid = element('div', 'choice-grid');
    [
      ['🔎', 'Take more pictures to check the change'],
      ['🛝', 'Build a playground in the forest'],
      ['🪁', 'Ignore the pictures']
    ].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const outcomes = [
          'You chose to take more pictures. Repeated evidence helps scientists check the change before acting.',
          'You chose to build a playground. That action did not investigate the forest change.',
          'You chose to ignore the pictures. The possible change was not investigated.'
        ];
        const wrongReasons = [
          '',
          'A playground does not help scientists check the forest change.',
          'Ignoring the pictures leaves the possible change unexplained.'
        ];
        const isCorrect = index === 0;
        const message = isCorrect
          ? `Good choice! ${outcomes[index]}`
          : `Good try! ${wrongReasons[index]} More pictures give scientists more evidence.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          setGuide('The plan happened. Continue to the communication mission.');
          appendOutcomeAction('COMMUNICATION MISSION →', () => {
            state.mission = 6;
            show('communication');
          });
          playTone(660);
        }, renderTreesDecision);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('trees'));
    appendNavigation();
  }

  function renderCommunication() {
    state.mission = 6;
    state.communicationStep = 0;
    if (!state.parts.has('antenna')) {
      renderCommunicationWithoutAntenna();
      return;
    }
    setGuide('A communication satellite relays a signal. Build a route from Town A to Town B.');
    content.append(heading('LEVEL 6 • CONNECT THE WORLD', 'Deliver the message!', 'Step 1: Which route sends the signal correctly?'));
    const grid = element('div', 'choice-grid');
    grid.classList.add('route-choice-grid');
    [
      { route: ['🏠', '🛰️', '🏠'], label: 'Town A → Satellite → Town B' },
      { route: ['🏠', '🏠', '🛰️'], label: 'Town A → Town B → Satellite' },
      { route: ['🛰️', '🌙', '🏠'], label: 'Satellite → Moon → Town B' }
    ].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.classList.add('route-choice');
      const routeIcons = element('span', 'route-icons');
      option.route.forEach((icon, routeIndex) => {
        routeIcons.append(element('span', 'route-icon', icon));
        if (routeIndex < option.route.length - 1) {
          routeIcons.append(element('span', 'route-arrow', '→'));
        }
      });
      choice.append(routeIcons, element('span', 'route-label', option.label));
      choice.addEventListener('click', () => {
        const outcomes = [
          'The signal traveled from Town A to the satellite and then to Town B.',
          'The signal went from Town A to Town B directly. The satellite was not used.',
          'The signal went from the satellite toward the Moon. Town B did not receive it.'
        ];
        const wrongReasons = [
          '',
          'A direct town-to-town route does not use the satellite as a relay.',
          'The Moon is not the middle stop for this message.'
        ];
        const isCorrect = index === 0;
        const message = isCorrect
          ? `Good choice! ${outcomes[index]}`
          : `Good try! ${wrongReasons[index]} A satellite can pass a message from one town to another.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          renderCommunicationDecode();
          playTone(660);
        }, renderCommunication);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('communication'));
    appendNavigation();
  }

  function renderCommunicationWithoutAntenna() {
    setGuide('Your satellite has no antenna, so it cannot send or receive a message with Earth.');
    content.append(heading('LEVEL 6 • COMMUNICATION LIMIT', 'The signal cannot travel', 'This design cannot communicate. Choose the component that would solve the problem.'));
    content.append(createEquipmentNotice('📡 Antenna missing', 'An antenna sends and receives information. Without one, the satellite cannot relay the town’s message.', 'limitation'));
    const grid = element('div', 'choice-grid');
    [
      ['➕', 'Add an antenna now'],
      ['➡️', 'Continue without an antenna']
    ].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const isCorrect = index === 0;
        const message = isCorrect
          ? 'Good choice! An antenna sends and receives messages. Add it now before moving on.'
          : 'Good try! Without an antenna, the satellite cannot send a message to Earth.';
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          appendOutcomeAction('ADD ANTENNA NOW', () => addComponentInMission('antenna', renderCommunication));
          playTone(660);
        }, renderCommunicationWithoutAntenna);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('communication'));
    appendNavigation();
  }

  function renderCommunicationDecode() {
    content.querySelector('.choice-grid')?.remove();
    content.querySelector('.hint-row')?.remove();
    content.querySelector('.navigation-row')?.remove();
    content.append(heading('STEP 2 • DECODE THE SIGNAL', 'What did Town B receive?', 'The satellite relayed: “SUN + CAMERA + ANTENNA”. Choose the best meaning.'));
    const grid = element('div', 'choice-grid');
    [
      ['📷', 'A camera uses sunlight to power itself and sends pictures'],
      ['🌙', 'A moon is sending a weather warning'],
      ['🚗', 'A car is traveling to Town B']
    ].forEach((option, index) => {
      const choice = element('button', 'choice');
      choice.type = 'button';
      choice.innerHTML = `<span class="choice-icon">${option[0]}</span>${option[1]}`;
      choice.addEventListener('click', () => {
        const outcomes = [
          'The message means a camera uses sunlight to collect pictures and an antenna sends them.',
          'You interpreted the message as a moon warning. The words SUN, CAMERA, and ANTENNA describe a satellite system.',
          'You interpreted the message as a car. The words SUN, CAMERA, and ANTENNA describe a satellite system.'
        ];
        const wrongReasons = [
          '',
          'The words SUN, CAMERA, and ANTENNA describe a satellite, not a moon warning.',
          'The words SUN, CAMERA, and ANTENNA describe a satellite, not a car.'
        ];
        const isCorrect = index === 0;
        const message = isCorrect
          ? `Good choice! ${outcomes[index]}`
          : `Good try! ${wrongReasons[index]} A camera takes pictures and an antenna sends them.`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          setGuide('The message was interpreted. Complete two short lessons before the final challenge.');
          appendOutcomeAction('LEARN ABOUT GRAVITY →', () => {
            state.gravityLessonStep = 0;
            show('gravityLesson');
          });
          playTone(660);
        }, renderCommunicationDecode);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('communication'));
    appendNavigation();
  }

  function appendLessonNavigation(backAction, nextAction, nextLabel = 'CONTINUE →', canContinue = true) {
    const row = element('div', 'button-row navigation-row lesson-navigation');
    row.append(button('← BACK', backAction, false));
    if (nextAction) {
      const next = button(nextLabel, nextAction);
      next.disabled = !canContinue;
      row.append(next);
    }
    content.append(row);
  }

  function lessonSummary(items, className = 'lesson-summary-grid') {
    const grid = element('div', className);
    items.forEach(item => {
      const card = element('div', 'lesson-summary-card');
      if (item.icon) card.append(element('span', 'lesson-summary-icon', item.icon));
      card.append(element('p', '', item.text || item.summary));
      grid.append(card);
    });
    return grid;
  }

  function renderGravityLesson() {
    state.mission = 6;
    const step = state.gravityLessonStep;
    const titles = [
      'What Keeps a Satellite in Space?',
      'Meet Gravity!',
      'Forward Motion + Gravity',
      "Let's Check Your Knowledge!"
    ];
    const dialogue = [
      LEARNING_DIALOGUE.gravityIntro,
      LEARNING_DIALOGUE.gravityDefinition,
      LEARNING_DIALOGUE.gravityOrbitLead,
      'Choose the best answer. You can try again if you need to.'
    ];
    setGuide(dialogue[step]);
    content.append(heading(`SECTION 1 • SCREEN ${step + 1} OF 4`, titles[step], 'HOW DOES GRAVITY KEEP SATELLITES IN ORBIT?'));

    if (step === 1) {
      content.append(element('p', 'lesson-key-idea', "Earth's gravity pulls satellites toward Earth."));
    } else if (step === 2) {
      content.append(element('p', 'lesson-narrative', LEARNING_DIALOGUE.gravityOrbitPath));
      content.append(element('p', 'lesson-narrative', LEARNING_DIALOGUE.gravityOrbitConclusion));
      content.append(lessonSummary([
        { icon: '⬇️', text: 'Gravity pulls the satellite inward.' },
        { icon: '➡️', text: 'Forward motion carries the satellite ahead.' },
        { icon: '🌍', text: 'Together, they create an orbit.' }
      ]));
    } else if (step === 3) {
      content.append(element('p', 'lesson-question', 'What two things work together to keep a satellite in orbit?'));
      const grid = element('div', 'choice-grid lesson-answer-grid');
      [
        'A. Sunlight and batteries',
        'B. Gravity and forward motion',
        'C. Wind and clouds'
      ].forEach((answer, index) => {
        const choice = element('button', 'choice', answer);
        choice.type = 'button';
        choice.addEventListener('click', () => {
          if (choice.disabled) return;
          if (index === 1) {
            [...grid.children].forEach(node => { node.disabled = true; });
            choice.classList.add('correct');
            say(LEARNING_DIALOGUE.gravityCorrect);
            appendOutcomeAction('CONTINUE TO SATELLITE PARTS →', () => {
              state.satelliteLessonStep = 0;
              state.componentLessonTab = 'solar';
              state.componentTopicsSeen = new Set();
              show('satelliteLesson');
            });
          } else {
            choice.classList.add('wrong');
            say(LEARNING_DIALOGUE.gravityIncorrect, true);
          }
        });
        grid.append(choice);
      });
      content.append(grid);
      appendLessonNavigation(
        () => {
          state.gravityLessonStep--;
          show('gravityLesson', false);
        },
        null
      );
      return;
    }

    const back = step === 0
      ? goBack
      : () => {
        state.gravityLessonStep--;
        show('gravityLesson', false);
      };
    const next = () => {
      state.gravityLessonStep++;
      show('gravityLesson', false);
    };
    appendLessonNavigation(back, next);
  }

  function renderLessonComponentTabs(parts) {
    const tabs = element('div', 'lesson-component-tabs');
    parts.forEach(part => {
      const tab = button(`${part.icon} ${part.label}`, () => {
        state.componentLessonTab = part.id;
        show('satelliteLesson', false);
      }, false);
      tab.classList.add('lesson-tab');
      tab.setAttribute('aria-pressed', String(state.componentLessonTab === part.id));
      tabs.append(tab);
    });
    return tabs;
  }

  function renderSatelliteLesson() {
    state.mission = 6;
    const step = state.satelliteLessonStep;
    if (step === 1 && !['solar', 'battery'].includes(state.componentLessonTab)) {
      state.componentLessonTab = 'solar';
    } else if (step === 2 && !['camera', 'antenna'].includes(state.componentLessonTab)) {
      state.componentLessonTab = 'camera';
    }
    const titles = [
      "What's Inside a Satellite?",
      'Where Does Your Satellite Get Its Energy?',
      'Seeing and Communicating with Earth',
      'Collecting Information',
      "Your Satellite's Special Parts"
    ];
    const descriptions = [
      'SECTION 2 • SCREEN 1 OF 5',
      'SECTION 2 • SCREEN 2 OF 5',
      'SECTION 2 • SCREEN 3 OF 5',
      'SECTION 2 • SCREEN 4 OF 5',
      'SECTION 2 • SCREEN 5 OF 5'
    ];
    const dialogue = [
      LEARNING_DIALOGUE.satelliteIntro,
      state.componentLessonTab === 'solar' ? LEARNING_DIALOGUE.solarPanels : LEARNING_DIALOGUE.battery,
      state.componentLessonTab === 'camera' ? LEARNING_DIALOGUE.camera : LEARNING_DIALOGUE.antenna,
      LEARNING_DIALOGUE.scienceSensorIntro,
      LEARNING_DIALOGUE.componentsReviewIntro
    ];
    setGuide(dialogue[step]);
    content.append(heading(descriptions[step], titles[step], 'GETTING TO KNOW YOUR SATELLITE'));

    if (step === 1 || step === 2) {
      const parts = step === 1
        ? LESSON_COMPONENTS.slice(0, 2)
        : LESSON_COMPONENTS.slice(2, 4);
      state.componentTopicsSeen.add(state.componentLessonTab);
      const selected = parts.find(part => part.id === state.componentLessonTab) || parts[0];
      content.append(renderLessonComponentTabs(parts));
      content.append(lessonSummary(
        [{ icon: selected.icon, text: selected.summary }],
        'lesson-component-info'
      ));
    } else if (step === 3) {
      content.append(element('p', 'lesson-section-label', 'Sensors can measure things like:'));
      content.append(lessonSummary([
        { icon: '🌡️', text: 'Temperature: How hot or cold something is.' },
        { icon: '💡', text: 'Light: How much light is present.' },
        { icon: '🌍', text: 'Other environmental conditions around Earth.' }
      ]));
      content.append(element('p', 'lesson-narrative', LEARNING_DIALOGUE.scienceSensorConclusion));
      content.append(element('p', 'lesson-key-idea', 'Science sensors collect measurements that help scientists study Earth.'));
    } else if (step === 4) {
      const figure = element('div', 'lesson-satellite-figure');
      figure.append(element('div', 'lesson-satellite-icon', '🛰️'));
      figure.append(lessonSummary(LESSON_COMPONENTS, 'lesson-component-legend'));
      content.append(figure);
      content.append(element('p', 'lesson-narrative', LEARNING_DIALOGUE.componentsReviewConclusion));
    }

    const back = step === 0
      ? goBack
      : () => {
        state.satelliteLessonStep--;
        show('satelliteLesson', false);
      };
    if (step === 4) {
      appendLessonNavigation(back, () => {
        state.challengeIndex = 0;
        show('challenge');
      }, 'START FINAL CHALLENGE →');
      return;
    }

    const next = () => {
      state.satelliteLessonStep++;
      if (step === 0) state.componentLessonTab = 'solar';
      if (step === 1) state.componentLessonTab = 'camera';
      show('satelliteLesson', false);
    };
    const topicsComplete = step === 1
      ? state.componentTopicsSeen.has('solar') && state.componentTopicsSeen.has('battery')
      : step === 2
        ? state.componentTopicsSeen.has('camera') && state.componentTopicsSeen.has('antenna')
        : true;
    if (!topicsComplete) {
      content.append(element('p', 'lesson-progress-note', 'Explore both parts to continue.'));
    }
    appendLessonNavigation(back, next, 'CONTINUE →', topicsComplete);
  }

  function renderChallenge() {
    state.mission = 7;
    const item = FINAL_CHALLENGE[state.challengeIndex];
    setGuide('The final challenge combines everything you learned. Use evidence, not guesses!');
    content.append(heading(`FINAL CHALLENGE • ${state.challengeIndex + 1} OF ${FINAL_CHALLENGE.length}`, item.q, 'Choose the best answer. A hint is available if you need one.'));
    const grid = element('div', 'choice-grid');
    item.answers.forEach((answer, index) => {
      const choice = element('button', 'choice', answer);
      choice.type = 'button';
      choice.addEventListener('click', () => {
        const isCorrect = index === item.correct;
        const message = isCorrect
          ? `Good choice! ${item.explain}`
          : `Good try! ${item.wrong[index]} ${item.explain}`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          playTone(660);
          appendOutcomeAction(state.challengeIndex === FINAL_CHALLENGE.length - 1 ? 'SEE MY RESULTS →' : 'NEXT CHALLENGE →', () => {
            state.challengeIndex++;
            if (state.challengeIndex < FINAL_CHALLENGE.length) show('challenge');
            else show('complete');
          });
        }, renderChallenge);
      });
      grid.append(choice);
    });
    content.append(grid, hintRow('challenge'));
    appendNavigation();
  }

  function renderExtraQuiz() {
    state.mission = 0;
    setGuide('This optional challenge is just for extra practice. It does not change your main mission progress.');
    content.append(heading('OPTIONAL EXTRA CHALLENGE', 'Satellite Knowledge Quiz', 'Choose one answer for each question. You can try again after a wrong answer.'));

    const item = EXTRA_QUIZ[state.quizIndex];
    content.append(element('p', 'quiz-progress', `Question ${state.quizIndex + 1} of ${EXTRA_QUIZ.length}`));
    content.append(heading(`EXTRA CHALLENGE • ${state.quizIndex + 1}`, item.q, 'Choose the best answer.'));

    const grid = element('div', 'choice-grid');
    item.answers.forEach((answer, index) => {
      const choice = element('button', 'choice', answer);
      choice.type = 'button';
      choice.addEventListener('click', () => {
        const isCorrect = index === item.correct;
        const message = isCorrect
          ? `Great thinking! ${item.explain}`
          : `Good try! ${item.wrong[index]} ${item.explain}`;
        handleAnswerSelection(grid, choice, isCorrect, message, () => {
          state.quizScore++;
          const nextLabel = state.quizIndex === EXTRA_QUIZ.length - 1 ? 'SEE MY SCORE →' : 'NEXT QUESTION →';
          appendQuizAction(nextLabel, () => {
            state.quizIndex++;
            if (state.quizIndex < EXTRA_QUIZ.length) show('extraQuiz', false);
            else renderExtraQuizResults();
          });
        }, renderExtraQuiz, null, (label, action) => appendQuizAction(label, action, false));
      });
      grid.append(choice);
    });
    content.append(grid);
    appendExtraQuizNavigation();
  }

  function appendExtraQuizNavigation() {
    const row = element('div', 'button-row navigation-row');
    row.append(button('← BACK TO START', () => show('home'), false));
    row.append(button('RESTART EXTRA CHALLENGE', () => {
      state.quizIndex = 0;
      state.quizScore = 0;
      show('extraQuiz', false);
    }, false));
    content.append(row);
  }

  function appendQuizAction(label, action, primary = true) {
    content.querySelector('.navigation-row')?.remove();
    content.querySelector('.quiz-action')?.remove();
    const wrapper = element('div', 'outcome-action quiz-action');
    wrapper.append(button(label, action, primary));
    content.append(wrapper);
    appendExtraQuizNavigation();
  }

  function renderExtraQuizResults() {
    content.replaceChildren();
    clearFeedback();
    state.mission = 0;
    setGuide('You finished the optional challenge. Every try helped your brain learn!');
    content.append(heading('OPTIONAL EXTRA CHALLENGE COMPLETE', 'Great exploring!', `You scored ${state.quizScore} out of ${EXTRA_QUIZ.length}.`));
    const message = state.quizScore >= 8
      ? 'Amazing work! You used your satellite knowledge like a space engineer.'
      : state.quizScore >= 5
        ? 'Nice work! You are building strong satellite knowledge. Keep exploring!'
        : 'Good effort! Each answer helped you learn something new. Try again anytime!';
    content.append(element('p', 'quiz-result-message', message));
    const row = element('div', 'button-row');
    row.append(button('BACK TO START', () => show('home')));
    row.append(button('TRY EXTRA CHALLENGE AGAIN', () => {
      state.quizIndex = 0;
      state.quizScore = 0;
      show('extraQuiz', false);
    }, false));
    content.append(row);
  }

  function hintRow(type) {
    const row = element('div', 'hint-row');
    const hint = button('💡 NEED A HINT?', () => {
      const hints = HINTS[type];
      state.hintIndex = Math.min(state.hintIndex + 1, hints.length);
      say(state.hintIndex === 0 ? '' : hints[state.hintIndex - 1]);
      hint.textContent = state.hintIndex < hints.length ? '💡 ANOTHER HINT' : '💡 HINT USED';
    }, false);
    row.append(hint);
    return row;
  }

  function renderComplete() {
    state.mission = 7;
    setGuide('You did it, Engineer! You built a satellite, explored orbit, and helped Earth with science.');
    content.append(heading('MISSION COMPLETE', 'You’re a Satellite Expert!', `You explored ${FINAL_CHALLENGE.length} final engineering decisions. Fantastic experimenting!`));
    const cert = element('div', 'certificate');
    cert.innerHTML = '<div class="seal">🏆</div><p class="mini-label">SPACE AGENCY AWARD</p><h2>JUNIOR SATELLITE ENGINEER</h2><p>This certificate is proudly presented to</p><div class="certificate-name" id="certificateName">Junior Engineer</div><p>For completing My Satellite Adventure and helping Earth!</p><p class="mini-label">MISSION ACCOMPLISHED • EARTH THANKS YOU!</p>';
    content.append(cert);

    const nameInput = element('input', 'name-input');
    nameInput.type = 'text';
    nameInput.maxLength = 24;
    nameInput.placeholder = 'Enter your name (optional)';
    nameInput.setAttribute('aria-label', 'Name for certificate');
    nameInput.addEventListener('input', () => {
      document.getElementById('certificateName').textContent = nameInput.value.trim() || 'Junior Engineer';
    });

    const row = element('div', 'button-row');
    row.append(nameInput, button('PLAY AGAIN ↻', () => {
      state.parts.clear();
      state.orbitStep = 0;
      state.stormStep = 0;
      state.treesStep = 0;
      state.communicationStep = 0;
      state.gravityLessonStep = 0;
      state.satelliteLessonStep = 0;
      state.componentLessonTab = 'solar';
      state.componentTopicsSeen = new Set();
      state.challengeIndex = 0;
      state.buildReviewed = false;
      state.history = [];
      state.returnScreen = null;
      state.points = 0;
      state.backgroundStageTarget = 0;
      scoreText.textContent = '0 points';
      show('home');
    }));
    content.append(row);
  }

  function playTone(frequency) {
    if (!state.sound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const audio = new AudioContextClass();
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = frequency;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.08, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + 0.16);
      osc.onended = () => audio.close();
    } catch (_error) {
      // Sound is optional; the game still works without it.
    }
  }

  soundButton.addEventListener('click', () => {
    state.sound = !state.sound;
    soundButton.textContent = state.sound ? '🔊 Sound on' : '🔈 Sound off';
    soundButton.setAttribute('aria-pressed', String(state.sound));
    if (state.sound) playTone(520);
  });

  document.getElementById('homeLink').addEventListener('click', event => {
    event.preventDefault();
    show('home');
  });

  function clamp(value, minimum = 0, maximum = 1) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function easeInOut(value) {
    const t = clamp(value);
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 960 * dpr;
    canvas.height = 390 * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWorld() {
    if (!worldImage.complete || worldImage.naturalWidth === 0) return;
    const scale = Math.max(960 / worldImage.naturalWidth, 390 / worldImage.naturalHeight);
    const width = worldImage.naturalWidth * scale;
    const height = worldImage.naturalHeight * scale;
    ctx.drawImage(worldImage, (960 - width) / 2, (390 - height) / 2, width, height);
  }

  function drawScoreBackground(time) {
    const stage = state.backgroundStage;
    const starCount = 8 + Math.floor(stage * 22);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < starCount; i++) {
      const x = (i * 137 + 31) % 960;
      const y = (i * 71 + 19) % 345;
      const twinkle = 0.35 + Math.sin(time * 0.0015 + i) * 0.25;
      ctx.globalAlpha = twinkle * (0.35 + stage * 0.12);
      ctx.fillStyle = i % 4 === 0 ? '#ff9de7' : i % 3 === 0 ? '#75e5ed' : '#fff5bd';
      ctx.fillRect(x, y, i % 7 === 0 ? 4 : 2, i % 7 === 0 ? 4 : 2);
    }

    const glowAlpha = state.screen === 'communication' ? 0 : 1;
    const nebulaAlpha = clamp((stage - 0.6) / 1.4) * 0.28 * glowAlpha;
    if (nebulaAlpha > 0) {
      const nebula = ctx.createRadialGradient(180, 170, 15, 180, 170, 160);
      nebula.addColorStop(0, `rgba(255, 91, 194, ${nebulaAlpha})`);
      nebula.addColorStop(0.55, `rgba(102, 74, 212, ${nebulaAlpha * 0.7})`);
      nebula.addColorStop(1, 'rgba(42, 38, 122, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = nebula;
      ctx.fillRect(20, 10, 340, 330);
    }

    const finalAlpha = clamp((stage - 2.55) / 0.45) * 0.24 * glowAlpha;
    if (finalAlpha > 0) {
      const glow = ctx.createRadialGradient(770, 285, 10, 770, 285, 170);
      glow.addColorStop(0, `rgba(255, 217, 130, ${finalAlpha})`);
      glow.addColorStop(0.45, `rgba(239, 93, 194, ${finalAlpha * 0.75})`);
      glow.addColorStop(1, 'rgba(83, 48, 180, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = glow;
      ctx.fillRect(590, 100, 360, 350);
    }
    ctx.restore();
  }

  function drawAnimatedGradient(time) {
    const blend = 0.025;
    const interpolate = (current, target) => current.map((value, index) =>
      value + (target[index] - value) * blend
    );
    state.gradientCurrent = interpolate(state.gradientCurrent, state.gradientTarget);
    state.gradientCurrentSecondary = interpolate(state.gradientCurrentSecondary, state.gradientTargetSecondary);
    state.gradientCurrentAccent = interpolate(state.gradientCurrentAccent, state.gradientTargetAccent);

    if (state.screen === 'communication') {
      document.body.style.background = '#101849';
      return;
    }

    const rgb = values => `rgb(${values.map(value => Math.round(value)).join(',')})`;
    const drift = time * 0.00012;
    const firstX = 15 + Math.sin(drift) * 8;
    const firstY = 12 + Math.cos(drift * 0.8) * 7;
    const secondX = 82 + Math.cos(drift * 0.7) * 8;
    const secondY = 20 + Math.sin(drift * 0.9) * 8;
    document.body.style.background = `
      radial-gradient(circle at ${firstX}% ${firstY}%, ${rgb(state.gradientCurrentAccent)} 0, transparent 38%),
      radial-gradient(circle at ${secondX}% ${secondY}%, ${rgb(state.gradientCurrentSecondary)} 0, transparent 42%),
      linear-gradient(135deg, ${rgb(state.gradientCurrent)}, ${rgb(state.gradientCurrentSecondary)})
    `;
  }

  function drawSatellite(x, y, scale = 1, panelDeploy = 1, rotation = 0, targetCtx = ctx, time = 0, parts = state.parts) {
    const c = targetCtx;
    const attachElapsed = state.screen === 'build' && state.attachStart
      ? clamp((time - state.attachStart) / 500)
      : 1;
    const attachProgress = easeInOut(attachElapsed);
    const antennaDeploy = parts.has('antenna')
      ? (state.attachedPart === 'antenna' ? attachProgress : 1)
      : 0;
    const sensorDeploy = parts.has('sensor')
      ? (state.attachedPart === 'sensor' ? attachProgress : 1)
      : 0;
    const idleFloat = state.screen === 'build' ? Math.sin(time * 0.002) * 3 : 0;

    c.save();
    c.translate(x, y + idleFloat);
    c.rotate(rotation);
    c.scale(scale, scale);
    c.lineWidth = 3;
    c.lineJoin = 'miter';
    c.strokeStyle = '#17214d';

    if (parts.has('solar')) {
      const panelWidth = 14 + 26 * clamp(panelDeploy);
      [-1, 1].forEach(side => {
        const panelX = side < 0 ? -42 - panelWidth : 42;
        const panelY = -28;
        const panelHeight = 56;

        c.fillStyle = '#aebfd5';
        c.fillRect(side < 0 ? -46 : 38, -3, 8, 6);
        c.fillStyle = '#254375';
        c.fillRect(panelX, panelY, panelWidth, panelHeight);

        const columns = 4;
        const rows = 4;
        const cellWidth = panelWidth / columns;
        const cellHeight = panelHeight / rows;
        for (let column = 0; column < columns; column++) {
          for (let row = 0; row < rows; row++) {
            c.fillStyle = (column + row) % 2 === 0 ? '#3d76b8' : '#5797d3';
            c.fillRect(
              panelX + column * cellWidth + 1,
              panelY + row * cellHeight + 1,
              Math.max(1, cellWidth - 2),
              cellHeight - 2
            );
          }
        }
        c.strokeRect(panelX, panelY, panelWidth, panelHeight);
      });
    }

    c.fillStyle = '#b8c8dc';
    c.fillRect(-38, -35, 76, 70);
    c.strokeRect(-38, -35, 76, 70);
    c.fillStyle = '#eef4fb';
    c.fillRect(-31, -28, 62, 56);
    c.strokeRect(-31, -28, 62, 56);
    c.fillStyle = '#6ba9e8';
    c.fillRect(-21, -18, 42, 36);
    c.strokeRect(-21, -18, 42, 36);
    c.fillStyle = '#ffca57';
    c.fillRect(-12, -18, 24, 7);
    c.fillStyle = '#ff7a73';
    c.fillRect(-21, 11, 10, 7);
    c.fillStyle = '#79e2cb';
    c.fillRect(11, 11, 10, 7);

    if (parts.has('antenna')) {
      const antennaHeight = 24 * antennaDeploy;
      c.fillStyle = '#dce8f5';
      c.fillRect(-7, -58 + (24 - antennaHeight), 14, antennaHeight);
      c.strokeRect(-7, -58 + (24 - antennaHeight), 14, antennaHeight);
      c.fillStyle = '#ffca57';
      c.fillRect(-18, -68 + (24 - antennaHeight), 36, 10);
      c.strokeRect(-18, -68 + (24 - antennaHeight), 36, 10);
      c.fillStyle = '#79e2cb';
      c.fillRect(-5, -75 + (24 - antennaHeight), 10, 8);
      c.strokeRect(-5, -75 + (24 - antennaHeight), 10, 8);
    }

    if (parts.has('camera')) {
      c.fillStyle = '#263a61';
      c.fillRect(31, -10, 18, 20);
      c.strokeRect(31, -10, 18, 20);
      c.fillStyle = '#79d7ff';
      c.fillRect(36, -5, 8, 10);
      c.strokeRect(36, -5, 8, 10);
    }

    if (parts.has('sensor')) {
      const sensorOffset = 12 * (1 - sensorDeploy);
      c.fillStyle = '#ff7a73';
      c.fillRect(-29, 36 - sensorOffset, 18, 14);
      c.strokeRect(-29, 36 - sensorOffset, 18, 14);
      c.fillStyle = '#ffca57';
      c.fillRect(11, 36 - sensorOffset, 18, 14);
      c.strokeRect(11, 36 - sensorOffset, 18, 14);
    }

    if (parts.has('battery')) {
      c.fillStyle = '#ffd45e';
      c.fillRect(-54, -10, 16, 24);
      c.strokeRect(-54, -10, 16, 24);
      c.fillStyle = '#17214d';
      c.fillRect(-49, -15, 6, 5);
      c.fillRect(-49, 14, 6, 5);
    }

    c.restore();
  }

  function drawBuildSatellite(time) {
    if (!state.buildCtx || !state.buildCanvas) return;
    state.buildCtx.clearRect(0, 0, state.buildCanvas.width, state.buildCanvas.height);
    drawSatellite(115, 90, 0.55, 1, 0, state.buildCtx, time);
  }

  function drawOrbit(time) {
    const elapsed = (time - state.sceneStart) / 1000;
    const deploy = easeInOut(clamp(elapsed / 1.2));
    const angle = elapsed * 0.42;
    const radiusX = 265;
    const radiusY = 125;
    const earthCenterY = 160;
    const targetX = 480 + Math.cos(angle) * radiusX;
    const targetY = earthCenterY + Math.sin(angle) * radiusY;
    const x = 480 + (targetX - 480) * deploy;
    const y = earthCenterY + (targetY - earthCenterY) * deploy;
    const orbitRotation = Math.atan2(radiusY * Math.cos(angle), -radiusX * Math.sin(angle));
    const panelDeploy = easeInOut(clamp((elapsed - 0.35) / 0.85));
    const scale = 0.08 + 0.52 * deploy;
    if (state.orbitOutcome === 'tooFast') {
      const failureElapsed = (time - state.orbitFailureStart) / 1000;
      const escape = easeInOut(clamp(failureElapsed / 2.2));
      const tangentX = -Math.sin(angle);
      const tangentY = Math.cos(angle);
      const outwardX = Math.cos(angle);
      const outwardY = Math.sin(angle);
      const escapeX = (tangentX * 0.9 + outwardX * 0.45) * escape * 520;
      const escapeY = (tangentY * 0.9 + outwardY * 0.45) * escape * 320;
      drawSatellite(x + escapeX, y + escapeY, scale, panelDeploy, orbitRotation + escape * 0.35);
      return;
    }
    if (state.orbitOutcome === 'tooSlow') {
      const failureElapsed = (time - state.orbitFailureStart) / 1000;
      const fall = easeInOut(clamp(failureElapsed / 2.2));
      const fallX = x + (480 - x) * fall * 0.75;
      const fallY = y + (385 - y) * fall * 0.75;
      const floatWave = Math.sin(failureElapsed * 3.2) * 9 * (1 - fall);
      const shrinkingScale = scale * (1 - fall * 0.72);
      drawSatellite(
        fallX + floatWave,
        fallY + Math.cos(failureElapsed * 2.6) * 5,
        shrinkingScale,
        panelDeploy,
        orbitRotation + fall * 0.5
      );
      return;
    }
    if (state.orbitOutcome === 'lower') {
      const failureElapsed = (time - state.orbitFailureStart) / 1000;
      const drag = easeInOut(clamp(failureElapsed / 2.2));
      const smallMotionX = Math.sin(failureElapsed * 3) * 8 * drag;
      const smallMotionY = Math.cos(failureElapsed * 2.5) * 6 * drag;
      const dragX = x + (480 - x) * drag + smallMotionX;
      const dragY = y + (190 - y) * drag + smallMotionY;
      const rotation = orbitRotation * (1 - drag) + Math.sin(failureElapsed * 2) * 0.06 * drag;
      drawSatellite(dragX, dragY, scale * (1 - drag * 0.24), panelDeploy, rotation);
      return;
    }
    if (state.orbitOutcome === 'veryLow') {
      const failureElapsed = (time - state.orbitFailureStart) / 1000;
      const impact = easeInOut(clamp(failureElapsed / 2.2));
      const impactX = x + (480 - x) * impact;
      const impactY = y + (290 - y) * impact;
      if (failureElapsed <= 1.75) {
        drawSatellite(impactX, impactY, scale * (1 - impact * 0.25), panelDeploy, orbitRotation + impact * 0.7);
      }
      if (failureElapsed > 1.75) {
        drawExplosion(impactX, impactY, failureElapsed - 1.75);
      }
      return;
    }
    if (state.orbitOutcome === 'tooHigh') {
      const failureElapsed = (time - state.orbitFailureStart) / 1000;
      const climb = easeInOut(clamp(failureElapsed / 2.2));
      const highX = x + (x - 480) * climb * 0.8;
      const highY = y - climb * 190;
      drawSatellite(highX, highY, scale * (1 - climb * 0.25), panelDeploy, orbitRotation);
      const earthCenterX = 480;
      const earthCenterY = 190;
      const earthEdgeRadius = 155;
      const intendedDistanceFromEdge = Math.max(
        0,
        Math.hypot(x - earthCenterX, y - earthCenterY) - earthEdgeRadius
      );
      const satelliteDistanceFromEdge = Math.max(
        0,
        Math.hypot(highX - earthCenterX, highY - earthCenterY) - earthEdgeRadius
      );
      const distanceFromIntendedOrbit = Math.max(0, satelliteDistanceFromEdge - intendedDistanceFromEdge);
      const linkAlpha = 0.9 - 0.65 * clamp(distanceFromIntendedOrbit / 240);
      const stationX = 480;
      const stationY = 345;

      ctx.save();
      ctx.globalAlpha = linkAlpha;
      ctx.strokeStyle = '#ffd45e';
      ctx.fillStyle = '#ffd45e';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -(time * 0.02) % 14;
      ctx.beginPath();
      ctx.moveTo(highX, highY + 35);
      ctx.quadraticCurveTo(480, 250, stationX, stationY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(16, 24, 73, 0.85)';
      ctx.fillRect(stationX + 11, stationY - 25, 238, 22);
      ctx.fillStyle = '#ffe18a';
      ctx.font = 'bold 12px Nunito, sans-serif';
      ctx.fillText('SATELLITE - GROUND STATION LINK', stationX + 17, stationY - 10);
      ctx.beginPath();
      ctx.moveTo(stationX, stationY - 11);
      ctx.lineTo(stationX, stationY - 2);
      ctx.moveTo(stationX - 7, stationY);
      ctx.lineTo(stationX + 7, stationY);
      ctx.moveTo(stationX - 5, stationY - 13);
      ctx.arc(stationX, stationY - 13, 5, Math.PI, 0);
      ctx.stroke();
      ctx.restore();
      return;
    }
    drawSatellite(x, y, scale, panelDeploy, orbitRotation);
  }

  function drawMissionOrbit(time) {
    const elapsed = (time - state.sceneStart) / 1000;
    const angle = elapsed * 0.42;
    const x = 480 + Math.cos(angle) * 265;
    const y = 160 + Math.sin(angle) * 125;
    const orbitRotation = Math.atan2(125 * Math.cos(angle), -265 * Math.sin(angle));
    drawSatellite(x, y, 0.55, 1, orbitRotation);
  }

  function drawExplosion(x, y, elapsed) {
    const duration = 1.2;
    const progress = clamp(elapsed / duration);
    const fade = 1 - progress;
    ctx.save();

    ctx.globalAlpha = fade * 0.8;
    ctx.fillStyle = '#fff7b2';
    ctx.beginPath();
    ctx.arc(x, y, 12 + progress * 38, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 6 * fade;
    ctx.beginPath();
    ctx.arc(x, y, 14 + progress * 82, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 26; i++) {
      const angle = i * 2.399;
      const speed = 55 + (i * 17) % 72;
      const distance = speed * elapsed;
      const particleX = x + Math.cos(angle) * distance;
      const particleY = y + Math.sin(angle) * distance + 32 * elapsed * elapsed;
      const size = 4 + (i % 4);
      ctx.globalAlpha = fade;
      ctx.fillStyle = i % 3 === 0 ? '#fff3a6' : i % 3 === 1 ? '#ff7b45' : '#ffd45e';
      ctx.fillRect(particleX - size / 2, particleY - size / 2, size, size);
    }
    ctx.restore();
  }

  function drawStormScene() {
    ctx.fillStyle = '#c8d9ee';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(190 + i * 34, 160 + (i % 2) * 12, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 36px Nunito, sans-serif';
    ctx.fillText('?', 345, 190);
  }

  function drawLessonArrow(startX, startY, endX, endY, color) {
    const angle = Math.atan2(endY - startY, endX - startX);
    ctx.save();
    ctx.strokeStyle = '#17214d';
    ctx.lineWidth = 8;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.translate(endX, endY);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#17214d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-7, -9);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-15, -4);
    ctx.lineTo(-15, 4);
    ctx.lineTo(-7, 4);
    ctx.lineTo(-7, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawGravityLessonScene(time) {
    const centerX = 480;
    const centerY = 190;
    const radiusX = 235;
    const radiusY = 128;
    for (let index = 0; index < 64; index += 2) {
      const angle = index * Math.PI / 32;
      const x = centerX + Math.cos(angle) * radiusX;
      const y = centerY + Math.sin(angle) * radiusY;
      ctx.fillStyle = '#17214d';
      ctx.fillRect(Math.round(x) - 5, Math.round(y) - 5, 10, 10);
      ctx.fillStyle = '#ffdf73';
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
    }

    const animated = state.gravityLessonStep === 2;
    const angle = animated ? time * 0.0007 - Math.PI / 2 : -Math.PI / 2;
    const x = centerX + Math.cos(angle) * radiusX;
    const y = centerY + Math.sin(angle) * radiusY;
    const tangentX = -Math.sin(angle);
    const tangentY = Math.cos(angle);
    drawSatellite(x, y, 0.42, 1, Math.atan2(tangentY, tangentX), ctx, time);

    if (state.gravityLessonStep >= 1) {
      const inwardX = centerX - x;
      const inwardY = centerY - y;
      const inwardLength = Math.hypot(inwardX, inwardY);
      drawLessonArrow(
        x,
        y,
        x + inwardX / inwardLength * 54,
        y + inwardY / inwardLength * 54,
        '#ffdf73'
      );
      ctx.textAlign = 'left';
      ctx.font = 'bold 13px Nunito, sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#101849';
      ctx.fillStyle = '#fff5bd';
      const gravityLabelX = x + inwardX / inwardLength * 58 + 6;
      const gravityLabelY = y + inwardY / inwardLength * 58 + 5;
      ctx.strokeText('GRAVITY', gravityLabelX, gravityLabelY);
      ctx.fillText('GRAVITY', gravityLabelX, gravityLabelY);

      if (state.gravityLessonStep === 2) {
        drawLessonArrow(x, y, x + tangentX * 50, y + tangentY * 50, '#75e5ed');
        ctx.strokeStyle = '#101849';
        ctx.fillStyle = '#fff';
        ctx.strokeText('FORWARD MOTION', x + tangentX * 53 + 5, y + tangentY * 53 + 4);
        ctx.fillText('FORWARD MOTION', x + tangentX * 53 + 5, y + tangentY * 53 + 4);
      }
    }
  }

  function drawSatelliteLessonScene(time) {
    let visibleParts = LESSON_PART_SETS.all;
    if (state.satelliteLessonStep === 1 || state.satelliteLessonStep === 2) {
      visibleParts = LESSON_PART_SETS[state.componentLessonTab] || LESSON_PART_SETS.all;
    } else if (state.satelliteLessonStep === 3) {
      visibleParts = LESSON_PART_SETS.sensor;
    }
    drawSatellite(480, 170, 0.72, 1, 0, ctx, time, visibleParts);
  }

  function drawCommunicationScene(time) {
    const pointOnPath = (startX, startY, controlX, controlY, endX, endY, progress) => {
      const inverse = 1 - progress;
      return {
        x: inverse * inverse * startX + 2 * inverse * progress * controlX + progress * progress * endX,
        y: inverse * inverse * startY + 2 * inverse * progress * controlY + progress * progress * endY
      };
    };
    const drawSignalPath = (startX, startY, controlX, controlY, endX, endY) => {
      for (let step = 0; step <= 40; step += 2) {
        const { x, y } = pointOnPath(startX, startY, controlX, controlY, endX, endY, step / 40);
        ctx.fillStyle = '#17214d';
        ctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
        ctx.fillStyle = '#ffdf73';
        ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
      }
    };
    const drawSignalArrow = (startX, startY, controlX, controlY, endX, endY, progress) => {
      const point = pointOnPath(startX, startY, controlX, controlY, endX, endY, progress);
      const directionX = 2 * (1 - progress) * (controlX - startX) + 2 * progress * (endX - controlX);
      const directionY = 2 * (1 - progress) * (controlY - startY) + 2 * progress * (endY - controlY);
      ctx.save();
      ctx.translate(point.x, point.y);
      ctx.rotate(Math.atan2(directionY, directionX));
      ctx.fillStyle = '#ffdf73';
      ctx.strokeStyle = '#17214d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-7, -9);
      ctx.lineTo(-7, -4);
      ctx.lineTo(-15, -4);
      ctx.lineTo(-15, 4);
      ctx.lineTo(-7, 4);
      ctx.lineTo(-7, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawSignalPath(193, 244, 220, 20, 450, 32);
    drawSignalPath(510, 32, 740, 20, 767, 244);
    drawSignalArrow(193, 244, 220, 20, 450, 32, 0.62);
    drawSignalArrow(510, 32, 740, 20, 767, 244, 0.4);
    ctx.restore();

    drawCommunicationTown(170, 'TOWN A', '#63b88b');
    drawCommunicationTown(790, 'TOWN B', '#e38a62');
    drawSatellite(480, 32, 0.36, 1, 0, ctx, time);
  }

  function drawCommunicationTown(centerX, label, wallColor) {
    const drawHouse = (x, top, height) => {
      ctx.fillStyle = '#17214d';
      ctx.fillRect(x - 3, top + 5, 28, 6);
      ctx.fillRect(x, top, 22, 6);
      ctx.fillStyle = wallColor;
      ctx.fillRect(x, top + 11, 22, height - 11);
      ctx.strokeStyle = '#17214d';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, top + 11, 22, height - 11);
      ctx.fillStyle = '#ffdf73';
      ctx.fillRect(x + 4, top + 15, 5, 5);
      ctx.fillRect(x + 13, top + 15, 5, 5);
      ctx.fillStyle = '#26355e';
      ctx.fillRect(x + 9, top + height - 9, 5, 9);
    };

    ctx.save();
    drawHouse(centerX - 25, 232, 34);
    drawHouse(centerX + 3, 241, 25);
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Nunito, sans-serif';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#101849';
    ctx.strokeText(label, centerX, 300);
    ctx.fillStyle = '#fff5bd';
    ctx.fillText(label, centerX, 300);
    ctx.restore();
  }

  function drawScene(time) {
    ctx.clearRect(0, 0, 960, 390);
    drawWorld();
    drawScoreBackground(time);

    if (state.screen === 'launch') {
      if (state.launching) drawLaunchSatellite(time);
    } else if (state.screen === 'orbit') {
      drawOrbit(time);
    } else if (state.screen === 'storm') {
      drawMissionOrbit(time);
      drawStormScene();
    } else if (state.screen === 'trees') {
      drawMissionOrbit(time);
    } else if (state.screen === 'communication') {
      drawCommunicationScene(time);
    } else if (state.screen === 'gravityLesson') {
      drawGravityLessonScene(time);
    } else if (state.screen === 'satelliteLesson') {
      drawSatelliteLessonScene(time);
    } else if (state.screen === 'challenge') {
      drawMissionOrbit(time);
    } else if (state.screen === 'complete') {
      drawMissionOrbit(time);
      ctx.font = 'bold 48px Nunito, sans-serif';
      ctx.fillStyle = '#ffe18a';
      ctx.fillText('★  ★  ★', 390, 55);
    }

    function drawLaunchSatellite(time) {
      const elapsed = clamp((time - state.launchStart) / 1800);
      const lift = easeInOut(elapsed);
      const orbitAngle = 0.42 * 1.2;
      const orbitX = 480 + Math.cos(orbitAngle) * 265;
      const orbitY = 160 + Math.sin(orbitAngle) * 125;
      const startX = 480;
      const startY = 285;
      const x = startX + (orbitX - startX) * lift;
      const y = startY + (orbitY - startY) * lift;
      const scale = 0.08 + lift * 0.52;
      const orbitRotation = Math.atan2(125 * Math.cos(orbitAngle), -265 * Math.sin(orbitAngle));
      const rotation = orbitRotation * lift;
      drawSatellite(x, y, scale, easeInOut(clamp((elapsed - 0.35) / 0.65)), rotation);
    }
  }

  function animationLoop(time) {
    state.backgroundStage += (state.backgroundStageTarget - state.backgroundStage) * 0.025;
    drawAnimatedGradient(time);
    if (state.screen === 'build') drawBuildSatellite(time);
    const outcomeDuration = state.orbitOutcome === 'veryLow' ? 3000 : 2200;
    if (
      state.screen === 'orbit' &&
      state.orbitOutcome &&
      !state.orbitFailurePrompted &&
      time - state.orbitFailureStart >= outcomeDuration
    ) {
      renderOrbitRestartPrompt();
    }
    if (state.launching && time - state.launchStart >= 1800) {
      state.launching = false;
      state.mission = 3;
      show('orbit');
      state.sceneStart = time - 1200;
    }
    drawScene(time);
    requestAnimationFrame(animationLoop);
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  show('home');
  requestAnimationFrame(animationLoop);
})();
