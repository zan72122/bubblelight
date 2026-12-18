// A height field for the stone quays and houses. Trace the sky horizon in each
// azimuth, integrating cosine-weighted visibility and one diffuse bounce.
#include <algorithm>
#include <cmath>
#include <chrono>
#include <iostream>
#include <random>
#include <vector>
using namespace std;
constexpr int W=448,H=600,S=4, N=32, L=4;
constexpr double pi=3.14159265358979;
double river(double d){return 75+58*sin(d*.006+2)+.048*(d-600);}
struct Home {int x,d,w,b,h,r,angle,base;};
float field[H][W];
int main(){ ios::sync_with_stdio(false);
 auto start=chrono::steady_clock::now();
 mt19937 rng(913);auto randInt=[&](int a,int b){return uniform_int_distribution<int>(a,b)(rng);};
 vector<Home> houses;
 for(int j=0;j<30;j++){
  int d=517+j*58+(j/5)*19;
  for(int i=-7;i<16;i++){
   int x=i*57+randInt(-8,8)+round(19*sin(d*.011))+(j%2)*13,z=d+randInt(-8,8);
   if(abs(x-river(z))<95|| x>z*.57||x<-z*.31|| (z>1510&&z<2060&&abs(x-524)<225)
      || (z>975&&z<1160&&abs(x-404)<74)|| (z<740&&abs(x-184)<58)|| randInt(0,19)==0)continue;
   int angle=randInt(-22,22)+(randInt(0,3)==0?90:0);
   double rise=max(0.,abs(x-river(z))-125.);
   int base=round(rise*(.14+.08*sin(z*.009))+max(0,z-1620)*.083);
   Home a{x,z,randInt(27,43),randInt(30,46),randInt(22,67),randInt(19,45),angle,base};
   if(z-35<0 || z+35>=H*S || x+640-35<0 || x+640+35>=W*S)return 1;
   houses.push_back(a);
   double c=cos(angle*pi/180),s=sin(angle*pi/180);
   for(int v=(z-35)/S;v<=(z+35)/S;v++)
    for(int u=(x+640-35)/S;u<=(x+640+35)/S;u++){
     double dx=u*S-640-x, dz=z-v*S;
     double across=dx*c-dz*s;
     if(abs(across)<=a.w*.5&&abs(dx*s+dz*c)<=a.b*.5)
      field[v][u]=a.base+a.h+a.r*(1.-abs(across)*2/a.w);
    }
  }
 }
 cout<<"const homes=[";
 for(auto a:houses) cout<<"["<<a.x<<","<<a.d<<","<<a.w<<","<<a.b<<","<<a.h<<","<<a.r<<","<<a.angle<<","<<a.base<<"],";
 cout<<"];\n";
 int dx[N][24],dz[N][24];float inv[24];
 for(int k=0;k<N;k++)for(int l=0;l<24;l++){
  float r=1.2+l+l*l*.04;dx[k][l]=round(r*cos(k*2*pi/N));dz[k][l]=round(r*sin(k*2*pi/N));inv[l]=1/(r*S);
 }
 long long rays=0;
 for(int h=0;h<L;h++)for(int v=0;v<H;v++)for(int u=0;u<W;u++){
  float y=2+h*25,blocked=0,bounce=0;
  if(v>90&&u>47&&u<W-47&&v<H-47){
   for(int k=0;k<N;k++){
    float slope=0;int hit=0;
    for(int l=0;l<24;l++){
     float s=(field[v+dz[k][l]][u+dx[k][l]]-y)*inv[l];
     if(s>slope){slope=s;hit=l;}
    }
    float b=slope*slope/(1+slope*slope);
    blocked+=b;
    // Light reflected off warm masonry, weighted by orientation and sky access.
    bounce+=b*(.25f+.75f*clamp(-dx[k][hit]*inv[hit]*S,0.f,1.f))*(.26f+.74f*hit/24.f);
   }
   rays+=N;
  }
  clog.put((char)round(255*(1-blocked/N)));clog.put((char)round(255*bounce/N));
 }
 cout<<"// "<<houses.size()<<" houses, "<<rays<<" azimuths, "<<chrono::duration<double,milli>(chrono::steady_clock::now()-start).count()<<" ms\n";
}
