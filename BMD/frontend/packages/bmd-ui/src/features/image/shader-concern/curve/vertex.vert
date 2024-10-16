#version 300 es
in vec4 position;

out vec4 local_coord;

void main() {
          gl_Position = position;
          local_coord = position;
}