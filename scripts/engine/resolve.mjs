// Only for the Node test process. Resolve the same @/ paths as tsconfig.
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
const src = new URL('../../src/',import.meta.url);
registerHooks({
  resolve(name, context, next) {
    const path = name.startsWith('@/') ? new URL(name.slice(2),src)
      : name.startsWith('.') && context.parentURL?.startsWith(src.href) ? new URL(name,context.parentURL) : null;
    if (path && path.href.startsWith(src.href)) {
      for (const suffix of ['.ts','/index.ts']) {
        const candidate = new URL(path.href + suffix);
        if (existsSync(candidate)) return next(candidate.href,context);
      }
    }
    return next(name,context);
  }
});
