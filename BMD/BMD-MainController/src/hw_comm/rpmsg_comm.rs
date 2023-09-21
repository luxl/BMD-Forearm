use futures::ready;
use mio::event::Source;
use mio::unix::SourceFd;
use mio::{Interest, Registry, Token};
use nix::fcntl::OFlag;
use nix::sys::stat::Mode;
use std::io::Error;
use std::os::fd::{AsFd, AsRawFd, IntoRawFd, RawFd};
use std::pin::Pin;
use std::task::{Context, Poll};
use tokio::io::unix::AsyncFd;
use tokio::io::{AsyncRead, AsyncWrite, ReadBuf};

pub struct RpMsgCommunicator {
    fd: AsyncFd<RawFd>,
}

impl RpMsgCommunicator {
    pub fn open(path: &str) -> anyhow::Result<Self> {
        let fd = nix::fcntl::open(path, OFlag::O_RDWR | OFlag::O_NONBLOCK, Mode::empty())?;
        let async_fd = AsyncFd::new(fd.into_raw_fd())?;
        Ok(RpMsgCommunicator { fd: async_fd })
    }
}

impl Drop for RpMsgCommunicator {
    fn drop(&mut self) {
        let _ = nix::unistd::close(self.as_raw_fd());
    }
}

impl AsRawFd for RpMsgCommunicator {
    fn as_raw_fd(&self) -> RawFd {
        self.fd.as_raw_fd()
    }
}

impl IntoRawFd for RpMsgCommunicator {
    fn into_raw_fd(self) -> RawFd {
        self.fd.get_ref().as_raw_fd()
    }
}

impl Source for RpMsgCommunicator {
    fn register(
        &mut self,
        registry: &Registry,
        token: Token,
        interests: Interest,
    ) -> std::io::Result<()> {
        SourceFd(&self.as_raw_fd()).register(registry, token, interests)
    }

    fn reregister(
        &mut self,
        registry: &Registry,
        token: Token,
        interests: Interest,
    ) -> std::io::Result<()> {
        SourceFd(&self.as_raw_fd()).reregister(registry, token, interests)
    }

    fn deregister(&mut self, registry: &Registry) -> std::io::Result<()> {
        SourceFd(&self.as_raw_fd()).deregister(registry)
    }
}

impl AsyncRead for RpMsgCommunicator {
    fn poll_read(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        buf: &mut ReadBuf<'_>,
    ) -> Poll<std::io::Result<()>> {
        loop {
            let mut guard = ready!(self.fd.poll_read_ready(cx))?;
            match guard.try_io(|inner| {
                let x = nix::unistd::read(inner.as_raw_fd(), buf.initialize_unfilled())?;
                Ok(x)
            }) {
                Ok(Ok(bytes_read)) => {
                    buf.advance(bytes_read);
                    return Poll::Ready(Ok(()));
                }
                Ok(Err(err)) => {
                    return Poll::Ready(Err(err));
                }
                Err(_would_block) => {
                    continue;
                }
            }
        }
    }
}

impl AsyncWrite for RpMsgCommunicator {
    fn poll_write(
        self: Pin<&mut Self>,
        cx: &mut Context<'_>,
        buf: &[u8],
    ) -> Poll<Result<usize, Error>> {
        let x = nix::unistd::write(self.fd.as_raw_fd(), buf);

        match x {
            Ok(xx) => Poll::Ready(Ok(xx)),
            Err(e) => Poll::Ready(Err(std::io::Error::from(e))),
        }

        // loop {
        //     // println!("begin write poll");
        //     let mut guard = ready!(self.fd.poll_write_ready(cx))?;
        //     // println!("poll write ready");
        //     match guard.try_io(|inner| {
        //         // println!("prepare write");
        //         let x = nix::unistd::write(inner.as_raw_fd(), buf)?;
        //         // println!("write done");
        //         Ok(x)
        //     }) {
        //         Ok(result) => return Poll::Ready(result),
        //         Err(_would_block) => continue,
        //     }
        // }
    }

    fn poll_flush(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Result<(), Error>> {
        Poll::Ready(Ok(()))
        // let r = nix::sys::termios::tcdrain(self.fd.as_fd());
        // match r {
        //     Ok(rr) => Poll::Ready(Ok(rr)),
        //     Err(e) => Poll::Ready(Err(std::io::Error::from(e))),
        // }

        // loop {
        //
        //
        //     // let mut guard = ready!(self.fd.poll_write_ready(cx))?;
        //     // match guard.try_io(|inner| {
        //     //     nix::sys::termios::tcdrain(inner.as_fd())?;
        //     //     Ok(())
        //     // }) {
        //     //     Ok(result) => return Poll::Ready(result),
        //     //     Err(_would_block) => continue,
        //     // }
        // }
    }

    fn poll_shutdown(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Result<(), Error>> {
        let _ = self.poll_flush(cx)?;
        Ok(()).into()
    }
}
