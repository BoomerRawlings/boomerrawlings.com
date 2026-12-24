// Room art is a view of the simulation. It owns neither a clock nor saved state.
const figures = {
  cassiopeia: {
    stars: [[15,79],[49,39],[78,76],[112,46],[145,83]],
    line: 'M15 79 49 39 78 76 112 46 145 83',
  },
  kite: {
    stars: [[68,9],[106,32],[77,69],[38,41],[97,88],[123,100]],
    line: 'M77 69 38 41 68 9 106 32 77 69 Q79 89 97 88 T123 100',
    partial: {4:'M77 69 38 41 68 9 106 32Z',5:'M77 69 38 41 68 9 106 32 77 69 Q79 89 97 88'},
  },
  crown: {
    stars: [[39,89],[17,32],[58,55],[80,14],[102,55],[143,32],[121,89]],
    line: 'M39 89 17 32 58 55 80 14 102 55 143 32 121 89Z',
  },
  sail: {
    stars: [[80,12],[20,75],[80,75],[134,75],[113,99],[43,99]],
    line: 'M80 75V12L20 75H134L113 99H43L20 75 M80 12L134 75',
    partial: {3:'M80 75V12L20 75Z',4:'M80 75V12L20 75H134L80 12',5:'M80 75V12L20 75H134L113 99 M80 12L134 75'},
  },
  dipper: {
    stars: [[17,23],[37,26],[61,43],[79,53],[94,90],[130,84],[144,45]],
    line: 'M17 23 37 26 61 43 79 53 94 90 130 84 144 45 79 53',
  },
  flower: {
    stars: [[80,57],[80,10],[128,40],[111,98],[49,98],[32,40]],
    petals: ['Q51 10 80 10 T80 57','Q120 11 128 40 T80 57','Q132 78 111 98 T80 57','Q70 115 49 98 T80 57','Q42 71 32 40 T80 57'],
  },
  arc: {
    stars: [[15,82],[40,46],[80,32],[120,46],[145,82]],
    line: 'M15 82 Q23 58 40 46 Q80 18 120 46 Q137 58 145 82',
    partial: {3:'M15 82 Q23 58 40 46 Q59 32 80 32',4:'M15 82 Q23 58 40 46 Q80 18 120 46'},
  },
};

function svg(tag, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
}

// Drop missing points from an attempted trace, including their connecting
// strokes. Dipper and crown follow their star order until the last point.
export function skyFigure(pattern, {starSize=1, marks, dots=false} = {}) {
  const shape = Object.hasOwn(figures, pattern) ? figures[pattern] : figures.cassiopeia;
  const stars = shape.stars.slice(0, Number.isInteger(marks) ? Math.max(0,marks) : shape.stars.length);
  const count = stars.length;
  let line = count === shape.stars.length ? shape.line : shape.partial?.[count] ?? 'M'+stars.join(' ');
  if (shape.petals) line = 'M80 57 '+shape.petals.slice(0,count-1).join(' ');
  const map = svg('svg', {viewBox:'0 0 160 118', 'aria-hidden':true});
  map.append(svg('path', {
    d:dots || count<2 ? 'M0 0' : line, fill:'none', stroke:'currentColor', 'stroke-linejoin':'round',
    'stroke-linecap':'round', 'stroke-width':3, opacity:.63, pathLength:1,
  }));
  for (const [x,y] of stars) {
    map.append(svg('path', {
      d:'M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9Z',
      transform:`translate(${x} ${y}) scale(${starSize})`, fill:'currentColor', stroke:'currentColor',
      'stroke-width':2, 'stroke-linejoin':'round',
    }));
  }
  return map;
}

// The distant ridges sit below the chart. Neither the view nor the atlas
// contains an external image, font request or pointer target.
function landscape() {
  const hills = svg('svg', {class:'hills', viewBox:'0 0 420 94', preserveAspectRatio:'none'});
  const bands = [
    'M0 45Q48 15 103 36T237 36Q295 0 331 19T420 17V94H0Z',
    'M0 12Q32 6 76 44T200 61Q284 38 330 54T420 41V94H0Z',
    'M0 61Q27 45 109 71T288 69Q350 33 420 34V94H0Z',
    'M0 68Q74 47 161 83T324 76Q395 54 420 63V94H0Z',
  ];
  for (const d of bands) hills.append(svg('path', {d}));
  for (const [x,y] of [[53,65],[65,69],[72,68],[293,74],[302,69],[315,68],[353,56],[359,54],[379,50],[384,50],[395,52]]) {
    hills.append(svg('circle', {cx:x, cy:y, r:1.6}));
  }
  return hills;
}

function fieldGuide() {
  const book = svg('svg', {class:'field-guide', viewBox:'0 0 128 90', 'aria-hidden':true});
  const page = (d,fill) => book.append(svg('path',{d, fill}));
  page('M4 14L61 22H67L124 14L127 75L72 85Q64 94 56 85L1 75Z','#423858');
  page('M6 13L64 23L122 13L125 71L64 83L3 71Z','#b5808a');
  page('M10 10L64 18L118 10L120 68Q92 68 64 80Q42 68 8 68Z','#daae8f');
  page('M14 5Q44 1 64 15L64 77Q43 63 10 64Z','#f8e7be');
  page('M114 5Q84 1 64 15L64 77Q85 63 118 64Z','#f4d5a5');
  page('M64 15L69 12L67 74L64 77L60 74L59 12Z','#e0b892');
  page('M94 4L103 4L104 27L99 23L94 27Z','#ae617a');
  book.append(svg('g',{class:'plate'}));
  for (const [x,y,w] of [[23,49,22],[77,34,28],[77,42,24],[77,50,29],[77,58,17]]) {
    book.append(svg('path', {d:`M${x} ${y}l${w} ${x<60?3:-4}`, class:x>60?'text-line':'caption', stroke:'#a87769', 'stroke-width':2, 'stroke-linecap':'round'}));
  }
  return book;
}

function plate(book, name, compare, marks) {
  const draw = (x,y,w,known) => {
    const map = skyFigure(name, {marks:known});
    for (const [k,v] of Object.entries({x,y,width:w,height:w*.8,color:'#8b6682'})) map.setAttribute(k,v);
    return map;
  };
  const plates = [draw(14,14,45)];
  if (compare) plates.push(draw(74,26,36,marks));
  book.querySelector('.plate').replaceChildren(...plates);
}

function install(scene) {
  const sky = scene.querySelector('.sky');
  const chart = document.createElement('div');
  chart.className = 'sky-chart';
  sky.setAttribute('aria-hidden','true');
  const points = document.createElement('div');
  points.className = 'faint-points';
  const book = fieldGuide();
  sky.querySelector('svg').replaceWith(landscape(),chart,points);
  scene.querySelector('.shelf').after(book);
  return {chart,points,book};
}

let world;
export function paintWorld({goal,step,pattern,paused,target,progress,marks}) {
  const scene = document.querySelector('.scene');
  world ??= install(scene);
  const {chart,points,book} = world;
  const drawing = goal === 'arrange' && target && step > 0;
  const name = (drawing ? target : pattern) || 'cassiopeia';
  const visible = drawing ? marks : undefined;
  const figure = name + '-' + visible;
  if (chart.dataset.figure !== figure) {
    chart.dataset.figure = figure;
    chart.replaceChildren(skyFigure(name, {starSize:.69, marks:visible}));
  }
  if (goal === 'explore' && points.dataset.name !== target) {
    points.dataset.name = target;
    points.replaceChildren(skyFigure(target, {starSize:1.28,dots:true}));
  }
  if ((goal === 'read' || goal === 'reflect') && book.dataset.page !== goal+target+marks) {
    book.dataset.page = goal+target+marks;
    plate(book, target, goal === 'reflect', marks);
  }
  const activity = goal || 'idle';
  if (scene.dataset.place !== activity) scene.dataset.place = activity;
  scene.toggleAttribute('data-still', !!paused);
  // Reveal the line over the middle half of this activity, between the
  // approach and check. The animation never advances on a wall clock.
  const amount = drawing && step === 1 ? Math.min(1, Math.max(.02, (progress ?? 0)*2-.5)) : 1;
  chart.style.setProperty('--trace', String(1-amount));
}
