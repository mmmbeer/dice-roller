// Offscreen GLES renderer for preview.mjs. The Node script supplies both game
// shaders, the camera matrices and all triangle, label and material data.
#include <EGL/egl.h>
#include <GLES2/gl2.h>
#include <cstdio>
#include <cstdlib>
#include <vector>

static void require(bool success, const char *message) {
  if (!success) { std::fprintf(stderr,"%s\n",message); std::exit(1); }
}
template<class T> static std::vector<T> readArray(size_t count) {
  std::vector<T> data(count);
  require(std::fread(data.data(),sizeof(T),count,stdin)==count,"Incomplete scene data");
  return data;
}
static int integer() { return readArray<int>(1)[0]; }
static GLuint shader(GLenum type) {
  auto source=readArray<char>(integer());
  const char *ptr=source.data();
  const int size=source.size();
  GLuint id=glCreateShader(type);
  glShaderSource(id,1,&ptr,&size);
  glCompileShader(id);
  GLint ok;
  glGetShaderiv(id,GL_COMPILE_STATUS,&ok);
  if (!ok) {
    char log[2048];
    glGetShaderInfoLog(id,sizeof(log),nullptr,log);
    require(false,log);
  }
  return id;
}
int main() {
  int width=integer(),height=integer(),dice=integer();
  auto display=eglGetDisplay(EGL_DEFAULT_DISPLAY);
  require(eglInitialize(display,nullptr,nullptr),"EGL initialization failed");
  const int settings[]={EGL_SURFACE_TYPE,EGL_PBUFFER_BIT,EGL_RENDERABLE_TYPE,EGL_OPENGL_ES2_BIT,
    EGL_RED_SIZE,8,EGL_GREEN_SIZE,8,EGL_BLUE_SIZE,8,EGL_ALPHA_SIZE,8,EGL_DEPTH_SIZE,24,EGL_NONE};
  EGLConfig config;
  int count;
  require(eglChooseConfig(display,settings,&config,1,&count)&&count,"No compatible EGL config");
  const int dimensions[]={EGL_WIDTH,width,EGL_HEIGHT,height,EGL_NONE};
  const int version[]={EGL_CONTEXT_CLIENT_VERSION,2,EGL_NONE};
  auto surface=eglCreatePbufferSurface(display,config,dimensions);
  auto context=eglCreateContext(display,config,EGL_NO_CONTEXT,version);
  require(eglMakeCurrent(display,surface,surface,context),"Failed to start OpenGL ES");
  glViewport(0,0,width,height);
  glClearColor(0,0,0,0);
  glClear(GL_COLOR_BUFFER_BIT|GL_DEPTH_BUFFER_BIT);
  glEnable(GL_DEPTH_TEST);
  glEnable(GL_CULL_FACE);
  // Back-to-front, premultiplied output for compositing onto the tray.
  glEnable(GL_BLEND);
  glBlendFuncSeparate(GL_SRC_ALPHA,GL_ONE_MINUS_SRC_ALPHA,GL_ONE,GL_ONE_MINUS_SRC_ALPHA);
  while (dice--) {
    auto program=glCreateProgram();
    glAttachShader(program,shader(GL_VERTEX_SHADER));
    glAttachShader(program,shader(GL_FRAGMENT_SHADER));
    glLinkProgram(program);
    GLint linked;
    glGetProgramiv(program,GL_LINK_STATUS,&linked);
    require(linked,"Could not link shader");
    glUseProgram(program);
    auto uniform=[&](const char *name){return glGetUniformLocation(program,name);};
    glUniformMatrix4fv(uniform("projectionMatrix"),1,GL_FALSE,readArray<float>(16).data());
    glUniformMatrix4fv(uniform("modelViewMatrix"),1,GL_FALSE,readArray<float>(16).data());
    glUniformMatrix3fv(uniform("normalMatrix"),1,GL_FALSE,readArray<float>(9).data());
    glUniform1f(uniform("radius"),readArray<float>(1)[0]);
    glUniform3fv(uniform("tint"),1,readArray<float>(3).data());
    int planes=integer();
    glUniform4fv(uniform("planes"),planes,readArray<float>(4*planes).data());
    int vertices=integer();
    auto coords=readArray<float>(vertices*3),normals=readArray<float>(vertices*3),uv=readArray<float>(vertices*2);
    auto attribute=[&](const char *name,int size,float *ptr) {
      int loc=glGetAttribLocation(program,name);
      glVertexAttribPointer(loc,size,GL_FLOAT,GL_FALSE,0,ptr);
      glEnableVertexAttribArray(loc);
    };
    attribute("position",3,coords.data());
    attribute("normal",3,normals.data());
    attribute("uv",2,uv.data());
    GLuint textures[2];
    glGenTextures(2,textures);
    int groups=integer();
    while (groups--) {
      int start=integer(),length=integer();
      glUniform1f(uniform("bevel"),integer());
      for(int i=0;i<2;i++) {
        int size=integer();
        auto pixels=readArray<unsigned char>(size*size*4);
        glActiveTexture(GL_TEXTURE0+i);
        glBindTexture(GL_TEXTURE_2D,textures[i]);
        glTexParameteri(GL_TEXTURE_2D,GL_TEXTURE_MIN_FILTER,GL_LINEAR);
        glTexImage2D(GL_TEXTURE_2D,0,GL_RGBA,size,size,0,GL_RGBA,GL_UNSIGNED_BYTE,pixels.data());
        glUniform1i(uniform(i?"labelMap":"faceMap"),i);
      }
      glDrawArrays(GL_TRIANGLES,start,length);
      require(glGetError()==GL_NO_ERROR,"Drawing a face failed");
    }
    glDeleteTextures(2,textures);
    glDeleteProgram(program);
  }
  std::vector<unsigned char> pixels(width*height*4);
  glReadPixels(0,0,width,height,GL_RGBA,GL_UNSIGNED_BYTE,pixels.data());
  require(glGetError()==GL_NO_ERROR,"Reading card failed");
  std::fwrite(pixels.data(),1,pixels.size(),stdout);
  eglTerminate(display);
}
