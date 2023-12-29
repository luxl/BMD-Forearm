#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

const int REFINEMENT_STEPS = 4;
const int MAX_STEPS = 887;

float Z_range = distance(clip_world * vec4(0.0, 0.0, 1.0, 1.0), clip_world * vec4(0.0, 0.0, -1.0, 1.0));
float step_Relative = stepLength / Z_range;
float step_counts = (floor(1.0 / step_Relative));
if(step_counts < 1.0) {
step_counts = 1.0;
}

vec3 step_Vector = vec3(0.0, 0.0, step_Relative * 2.0);
vec3 start_LocalCoord = local_coord.xyz - step_Vector * ((step_counts - 1.0) / 2.0);

float cast_mip(vec3 start_loc, vec3 step, int nsteps) {
vec3 pixelSize = vec3(0.5, 0.5, 0.5);
float max_val = - 1e6;
int max_i = 100;
vec3 loc = start_loc;
for(int iter = 0;
iter < MAX_STEPS;
iter ++) {
if(iter >= nsteps) break;

vec4 world_coord = clip_world * vec4(loc.xyz, 1.0);
vec4 imageStart = image_affine * vec4(- 0.5, - 0.5, - 0.5, 1.0);
vec4 imageEnd = image_affine * vec4(0.5, 0.5, 0.5, 1.0);

vec4 pixelWidth = fwidth(world_coord);
vec4 pixelStart = vec4(world_coord.xyz - pixelWidth.xyz / 2.0, 1.0);
vec4 pixelEnd = vec4(world_coord.xyz + pixelWidth.xyz / 2.0, 1.0);

float xcounts = pixelWidth.x / pixelSize.x;
float ycounts = pixelWidth.y / pixelSize.y;
float zcounts = pixelWidth.z / pixelSize.z;

float rValue = 0.0;

int xNSelectStart = 0;
int xNSelectEnd = - 1;
int yNSelectStart = 0;
int yNSelectEnd = - 1;
int zNSelectStart = 0;
int zNSelectEnd = - 1;

float xStartRatio = 0.0;
float yStartRatio = 0.0;
float zStartRatio = 0.0;

float xEndRatio = 0.0;
float yEndRatio = 0.0;
float zEndRatio = 0.0;

xNSelectStart = int(floor((pixelStart.x - imageStart.x) / pixelSize.x));

xNSelectEnd = int(floor((pixelEnd.x - imageStart.x) / pixelSize.x));

yNSelectStart = int(floor((pixelStart.y - imageStart.y) / pixelSize.y));

yNSelectEnd = int(floor((pixelEnd.y - imageStart.y) / pixelSize.y));

zNSelectStart = int(floor((pixelStart.z - imageStart.z) / pixelSize.z));

zNSelectEnd = int(floor((pixelEnd.z - imageStart.z) / pixelSize.z));

if(xcounts == 0.0) {
xcounts = 1.0;
xStartRatio = 1.0;
xEndRatio = 1.0;
} else {
if(xNSelectStart == xNSelectEnd) {
float Ratio = abs(pixelStart.x - pixelEnd.x) / pixelSize.x;
xStartRatio = Ratio;
xEndRatio = Ratio;
} else {
xStartRatio = abs(imageStart.x + pixelSize.x * float(xNSelectStart + 1) - pixelStart.x) / pixelSize.x;
xEndRatio = abs(imageStart.x + pixelSize.x * float(xNSelectEnd) - pixelEnd.x) / pixelSize.x;
}
}

if(ycounts == 0.0) {
ycounts = 1.0;
yStartRatio = 1.0;
yEndRatio = 1.0;
} else {
if(yNSelectStart == yNSelectEnd) {
float Ratio = abs(pixelStart.y - pixelEnd.y) / pixelSize.y;
yStartRatio = Ratio;
yEndRatio = Ratio;
} else {
yStartRatio = abs(imageStart.y + pixelSize.y * float(yNSelectStart + 1) - pixelStart.y) / pixelSize.y;
yEndRatio = abs(imageStart.y + pixelSize.y * float(yNSelectEnd) - pixelEnd.y) / pixelSize.y;
}
}

if(zcounts == 0.0) {
zcounts = 1.0;
zStartRatio = 1.0;
zEndRatio = 1.0;
} else {
if(zNSelectStart == zNSelectEnd) {
float Ratio = abs(pixelStart.z - pixelEnd.z) / pixelSize.z;
zStartRatio = Ratio;
zEndRatio = Ratio;
} else {
zStartRatio = abs(imageStart.z + pixelSize.z * float(zNSelectStart + 1) - pixelStart.z) / pixelSize.z;
zEndRatio = abs(imageStart.z + pixelSize.z * float(zNSelectEnd) - pixelEnd.z) / pixelSize.z;
}
}

for(int i = xNSelectStart;
i <= xNSelectEnd;
i ++) {
for(int j = yNSelectStart;
j <= yNSelectEnd;
j ++) {
for(int k = zNSelectStart;
k <= zNSelectEnd;
k ++) {
float xRatio = 1.0;
float yRatio = 1.0;
float zRatio = 1.0;
if(i == xNSelectStart) {
xRatio = xStartRatio;
} else if(i == xNSelectEnd) {
xRatio = xEndRatio;
};
if(j == yNSelectStart) {
yRatio = yStartRatio;
} else if(j == yNSelectEnd) {
yRatio = yEndRatio;
};
if(k == zNSelectStart) {
zRatio = zStartRatio;
} else if(k == zNSelectEnd) {
zRatio = zEndRatio;
};
float r = sample1((inverse(clip_world) * vec4(imageStart.x + pixelSize.x * (float(i) + 0.5), imageStart.y + pixelSize.y * (float(j) + 0.5), imageStart.z + pixelSize.z * (float(k) + 0.5), world_coord.w)).xyz);
rValue = rValue + r * xRatio * yRatio * zRatio;

}
}
}

rValue = rValue / xcounts / zcounts / ycounts;
float val = rValue;
    // float val = sample1(loc);  
if(val > max_val) {
max_val = val;
max_i = iter;
}
loc += step;
}
  // vec3 iloc = start_loc + step * (float(max_i) - 0.5);
  // vec3 istep = step / float(REFINEMENT_STEPS);
  // for (int i=0; i<REFINEMENT_STEPS; i++) {
  //   max_val = max(max_val, sample1(iloc));
  //   iloc += istep;
  // }
return max_val;

  // TODO: FIX IT
  // return sample1(start_loc);
}