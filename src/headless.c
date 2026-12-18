// Compatibility for an offline single-process Chromium on restricted Linux.
// For its first unnamed AF_UNIX socketpair only, tolerate missing half-close.
// No external connections, syscall emulation or changes to browser binaries.
#define _GNU_SOURCE
#include <sys/socket.h>
#include <errno.h>
#include <dlfcn.h>
static int local[2]={-1,-1};
int socketpair(int family,int type,int protocol,int sv[2]){
 int (*fn)(int,int,int,int*)=dlsym(RTLD_NEXT,"socketpair");
 int rc=fn(family,type,protocol,sv);
 if(!rc && family==AF_UNIX && local[0]<0){local[0]=sv[0];local[1]=sv[1];}
 return rc;
}
int shutdown(int fd,int how){
 int (*fn)(int,int)=dlsym(RTLD_NEXT,"shutdown");
 int rc=fn(fd,how);
 if(rc<0 && errno==EPERM && how!=SHUT_RDWR && (fd==local[0]||fd==local[1]))return 0;
 return rc;
}
