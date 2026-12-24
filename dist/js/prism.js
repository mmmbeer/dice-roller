// Shared hue wheel for the inlay and the projected light on the tray.
export const spectrumShader=`
vec3 spectrum(float hue){
  vec3 ramp=abs(fract(hue+vec3(0.,.666667,.333333))*6.-3.)-1.;
  return smoothstep(vec3(-.13),vec3(1.13),ramp);
}
`
