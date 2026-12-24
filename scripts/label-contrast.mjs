// Apply to the pinned Dice Box output during runtime regeneration. The color
// and bump maps must use identical strokes or the finish clips the outline.
export function strengthenLabels(source){
  for(const ctx of ['f','v']){
    for(const size of ['y','x/128*24']){
      const font=ctx+'.font='+size+'+"pt "+r.font'
      if(!source.includes(font))throw Error('Missing Dice Box font '+font)
      source=source.replaceAll(font,ctx+'.font="bold "+'+size+'+"pt "+r.font')
    }
    // The d4 uses a larger atlas. Scale the stroke with the actual font.
    const stroke=ctx+'.lineWidth=5,'+ctx+'.strokeText'
    if(source.split(stroke).length!==3)throw Error('Unexpected Dice Box text strokes')
    for(const width of ['y*.14','x/128*24*.14']){
      source=source.replace(stroke,ctx+'.lineJoin="round",'+ctx+'.lineWidth='+width+','+ctx+'.strokeText')
    }
  }
  // Separate the 6/9 orientation dot from the thicker numeral on both maps.
  return source.replaceAll('Text("  .",P,T)','Text("  .",P+y*.18,T)')
}
