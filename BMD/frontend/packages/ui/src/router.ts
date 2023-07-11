// Modanic router

import {
  createContext,
  useEffect,
  useCallback,
  useContext,
  FC,
  createElement,
} from "react";
import { EMPTY, Observable } from "rxjs";
import { useStateObservable } from "./rxhook";
import { option, unit, mapTo, pipe, Endo, Unit, either } from "@chongming/fp";
import { affine, getOption, prism, set } from "@chongming/optics";

export interface RouterContext {
  readonly url: URL;
  readonly url$: Observable<URL>;
  readonly navigate: (url: URL) => void;
}

const DefaultContext: RouterContext = {
  url: new URL(window.location.toString()),
  url$: EMPTY,
  navigate: (url: URL) => {
    window.history.pushState(unit, "", url);
  },
};

const HistoryContext = createContext<RouterContext>(DefaultContext);

export const useRouter = (): RouterContext => {
  return useContext(HistoryContext);
};

// 基础路由环境, 整个APP仅可使用一次
export const PiRouter: FC<{}> = ({ children }) => {
  const defaultContext = useContext(HistoryContext);
  if (!(defaultContext === DefaultContext)) {
    throw Error("PiRouter can only used once");
  }
  const [state, setState, url$] = useStateObservable<URL>(
    () => new URL(window.location.toString())
  );
  useEffect(() => {
    const l = () => {
      setState(() => new URL(window.location.toString()));
    };
    window.addEventListener("popstate", l);

    return () => {
      window.removeEventListener("popstate", l);
    };
  }, []);
  const navigate = useCallback((url: URL) => {
    setState(() => url);
    defaultContext.navigate(url);
  }, []); // setState and defaultContext should be constant
  return createElement(
    HistoryContext.Provider,
    { value: { url: state, navigate, url$ } },
    children
  );
};

export const Redirect: FC<{ pathname: string }> = ({ pathname }) => {
  const { url, navigate } = useRouter();
  useEffect(() => {
    const u = new URL(url);
    u.pathname = pathname;
    navigate(u);
  }, []);
  return null;
};

export class RouteResult<T> {
  static fromURL(url: URL) {
    return new RouteResult<Unit>(unit, url.pathname, (_, p) => {
      const u = new URL(url.toString());
      u.pathname = p;
      return u;
    });
  }
  constructor(
    public readonly value: T,
    public readonly pathname: string,
    public readonly generate: (value: T, pathname: string) => URL
  ) {}
  toURL() {
    return this.generate(this.value, this.pathname);
  }
  updateValue(u: Endo<T>) {
    return new RouteResult(u(this.value), this.pathname, this.generate);
  }
  updatePathname(u: Endo<string>) {
    return new RouteResult(this.value, u(this.pathname), this.generate);
  }
  relativeURL(pathname: string) {
    return this.updatePathname(mapTo(pathname)).toURL();
  }
}

export class Router<A> {
  static startsWith<A extends string>(s: A) {
    return new Router<A>(({ value, pathname, generate }) => {
      if (pathname.startsWith(s)) {
        return option.some(
          new RouteResult<A>(s, pathname.slice(s.length), (_, pathname) =>
            generate(value, s + pathname)
          )
        );
      } else {
        return option.none<RouteResult<A>>();
      }
    });
  }
  static slash = Router.startsWith("/");
  static fragment: Router<string> = new Router<string>(
    ({ pathname, value, generate }) => {
      if (pathname.length === 0) {
        return option.none<RouteResult<string>>();
      }
      const i = pathname.indexOf("/");
      if (i >= 0) {
        const v = pathname.slice(0, i);
        return option.some(
          new RouteResult<string>(v, pathname.slice(i), (v, p) =>
            generate(value, v + p)
          )
        );
      } else {
        return option.some(
          new RouteResult<string>(pathname, "", (v, p) =>
            generate(value, v + p)
          )
        );
      }
    }
  );
  static unit: Router<Unit> = new Router<Unit>(
    ({ value, pathname, generate }) =>
      option.some(new RouteResult(unit, pathname, (_, p) => generate(value, p)))
  );
  static choose<A>(
    router: Router<A>,
    ...routers: readonly Router<A>[]
  ): Router<A> {
    return routers.reduce((p, c) => p.alt(c), router);
  }

  constructor(
    public readonly parse: <T>(
      r: RouteResult<T>
    ) => option.Option<RouteResult<A>>
  ) {}
  alt(router: Router<A>): Router<A> {
    return new Router<A>(
      (r) => pipe(this.parse(r)).then(option.alt(() => router.parse(r))).done
    );
  }
  then<R>(router: Router<R>): Router<R> {
    return new Router<R>(
      (r) => pipe(this.parse(r)).then(option.chain(router.parse)).done
    );
  }
  map<R>(f: (r: RouteResult<A>) => R) {
    return new Router<R>(
      (r) =>
        pipe(this.parse(r)).then(
          option.map(
            (r) =>
              new RouteResult(f(r), r.pathname, (_, p) =>
                r.generate(r.value, p)
              )
          )
        ).done
    );
  }
  ignore() {
    return this.then(Router.unit);
  }
  refine<R>(pr: prism.PrismC<A, R>): Router<R> {
    return new Router(
      (r) =>
        pipe(this.parse(r)).then(
          option.chain(
            ({ value, pathname, generate }) =>
              pipe(value)
                .then(getOption(pr))
                .then(
                  option.map(
                    (c) =>
                      new RouteResult(c, pathname, (c, p) =>
                        generate(set(pr)(c)(value), p)
                      )
                  )
                ).done
          )
        ).done
    );
  }
  toAffine<S>(): affine.Affine<RouteResult<S>, URL, A, A> {
    return affine.build(
      (s) =>
        option.unbuild(this.parse(s), {
          Some: (a) => either.right(a.value),
          None: () => either.left(s.toURL()),
        }),
      (s, a) =>
        pipe(this.parse(s))
          .then(option.map((ra) => ra.updateValue(mapTo(a)).toURL()))
          .then(option.getOrElse(() => s.toURL())).done
    );
  }
}
