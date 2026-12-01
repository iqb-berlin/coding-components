# @iqb/codebook-generator

Generate JSON and Word codebooks in Node or the browser. Install
`@iqb/codebook-generator` for applications that only use the codebook.

| Entry point | API |
| --- | --- |
| `@iqb/codebook-generator` or `@iqb/codebook-generator/codebook-generator` | JSON and DOCX generators, available through ESM and CommonJS |
| `@iqb/codebook-generator/codebook-models` | Shared TypeScript types for units, selections and export settings |
| `@iqb/codebook-generator/codebook-export` | Angular standalone export form |
| `@iqb/codebook-generator/translations` | German dictionary, translation loader and translation helpers |

The generator and model types can be used in a plain Node application. For the
export form, supply Angular 21, Angular Material and CDK 21, Angular Forms,
`@ngx-translate/core` 15 and RxJS 7.8 in your Angular application. The
translation loader uses RxJS. The package manifest lists the supported peer ranges.

To migrate a codebook-only host, replace the dependency
`@iqb/ngx-coding-components` with `@iqb/codebook-generator` and change the
package name in imports for the four entry points. Hosts that also use the
Schemer can keep the editor package and all existing imports.
