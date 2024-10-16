#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;
uniform vec4 roiColor;

void main() {

          color = roiColor;
    // color = vec4(local_coord.x,local_coord.y,0.5,1.0);
    // color = vec4(0.0, 1.0, 0.0,1.0);
}