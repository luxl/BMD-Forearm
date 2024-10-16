#version 300 es
precision highp float;
in vec4 position;
uniform mat4 world_clip;
out vec4 local_coord;

void main() {
          vec4 p = world_clip * position;
          gl_Position = p;

}