#version 300 es
precision highp float;
in vec4 local_coord;
out vec4 color;

uniform mat4 image_affine;
uniform mat4 tile_affine;
uniform mat4 clip_world;
uniform vec4 color1;
uniform highp sampler3D image;
uniform highp isampler3D iImage;
uniform highp usampler3D uImage;

uniform float region_value;
uniform float showEdge;
uniform float showRegion;

uniform highp float dataType;

void main() {

  vec3 worldCoord = (clip_world * vec4(local_coord.xyz, 1.0f)).xyz;
  vec3 texcoords = (inverse(image_affine) * vec4(worldCoord, 1.0f)).xyz + 0.5f;
  vec3 tileCoord = (inverse(tile_affine) * vec4(worldCoord, 1.0f)).xyz + 0.5f;

  float rValue = 0.0f;
  if(texcoords.x >= 0.0f && texcoords.y >= 0.0f && texcoords.z >= 0.0f && texcoords.x <= 1.0f && texcoords.y <= 1.0f && texcoords.z <= 1.0f) {

    vec2 uv = texcoords.xz;
    vec2 uvStep = uv / gl_FragCoord.xy;
    // rValue = vec4(texture(image, texcoords)).r;

    if(dataType == 1.0f) {
      rValue = vec4(texture(iImage, texcoords)).r;
    } else if(dataType == 0.0f) {
      rValue = vec4(texture(image, texcoords)).r;
    } else if(dataType == 2.0f) {
      rValue = vec4(texture(uImage, texcoords)).r;
    } else {
      rValue = 100.0f;
    }

        // color = vec4(0.5,1.0,0.5,0.6);

        // color =  color1;
  } else if(tileCoord.x > 0.0f && tileCoord.x < 1.0f && tileCoord.z > 0.0f && tileCoord.z < 1.0f) {

  } else {
    rValue = 0.0f;

  }

  if((region_value > rValue - 0.000001f) && ((region_value < rValue + 0.000001f))) {
    if(showRegion == 1.0f) {
      color = color1;
    }

  }
  if(rValue == 100.0f && showEdge == 1.0f) {
    color = vec4(198.0f / 255.0f, 195.0f / 255.0f, 0.0f, 1.0f);
  }
}