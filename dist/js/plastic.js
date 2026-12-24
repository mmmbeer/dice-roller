// The die, picker and plain matching tray share one palette in rainbow order.
export const plastics = [
  ['Red',        '#de1522', '#68212c', '#280b16', '#ff9f9f'],
  ['Orange',     '#ff7914', '#783812', '#2c130e', '#ffc27c'],
  ['Yellow',     '#ffda14', '#755912', '#291d0b', '#ffea95'],
  ['Light Green','#90e96a', '#39642c', '#112816', '#bcff98'],
  ['Green',      '#068442', '#165537', '#082319', '#7af5ac'],
  ['Teal',       '#007d80', '#134e53', '#081a21', '#6af4eb'],
  ['Light Blue', '#77ceff', '#365f85', '#112440', '#b9edff'],
  ['Blue',       '#164fe3', '#1b3b83', '#081531', '#97baff'],
  ['Navy',       '#102960', '#354979', '#0c1532', '#a3b7f5'],
  ['Violet',     '#7035ef', '#472c88', '#170f36', '#c8b0ff'],
  ['Purple',     '#961197', '#611c63', '#240d2d', '#fdadff'],
  ['Pink',       '#ff86bb', '#812554', '#350f25', '#ffbad7'],
  ['Brown',      '#82441f', '#583822', '#21150f', '#edc4a4'],
  ['White',      '#ffffff', '#676876', '#212130', '#ffffff'],
  ['Gray',       '#969ba3', '#46495a', '#191b26', '#cccfd6'],
  ['Black',      '#141419', '#40404b', '#121218', '#b8b7c8']
].map(([name,color,center,edge,trim])=>({
  id:'plastic-'+name.toLowerCase().replaceAll(' ','-'),name,color,center,edge,trim
}))
