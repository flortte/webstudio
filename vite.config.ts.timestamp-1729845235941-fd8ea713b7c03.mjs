// vite.config.ts
import { loadEnv } from "file:///D:/project/iCloudStudioNewV3/node_modules/vite/dist/node/index.js";
import vue from "file:///D:/project/iCloudStudioNewV3/node_modules/@vitejs/plugin-vue/dist/index.mjs";
import Components from "file:///D:/project/iCloudStudioNewV3/node_modules/unplugin-vue-components/dist/vite.js";
import {
  AntDesignVueResolver
} from "file:///D:/project/iCloudStudioNewV3/node_modules/unplugin-vue-components/dist/resolvers.js";
import Unocss from "file:///D:/project/iCloudStudioNewV3/node_modules/unocss/dist/vite.mjs";
import { presetUno, presetAttributify, presetIcons } from "file:///D:/project/iCloudStudioNewV3/node_modules/unocss/dist/index.mjs";

// src/style/uno.ts
var rules = [
  [/^font-size-([\.\d]+)$/, ([_, num]) => ({ "font-size": `${num}px` })],
  [/^m-([\.\d]+)$/, ([_, num]) => ({ margin: `${num}px` })],
  [/^m-r-([\.\d]+)$/, ([_, num]) => ({ "margin-right": `${num}px` })],
  [/^m-b-([\.\d]+)$/, ([_, num]) => ({ "margin-bottom": `${num}px` })],
  [/^m-t-([\.\d]+)$/, ([_, num]) => ({ "margin-top": `${num}px` })],
  [/^m-l-([\.\d]+)$/, ([_, num]) => ({ "margin-left": `${num}px` })],
  [/^p-([\.\d]+)$/, ([_, num]) => ({ padding: `${num}px` })],
  [/^p-t-([\.\d]+)$/, ([_, num]) => ({ "padding-top": `${num}px` })],
  [/^height-([\.\d]+)$/, ([_, num]) => ({ height: `${num}vh` })],
  [/^width-([\.\d]+)$/, ([_, num]) => ({ width: `${num}px` })],
  [
    "div-full",
    { width: "100%", height: "100%", margin: "0px", padding: "0px" }
  ],
  ["screen-full", { width: "100vw", height: "100vh" }],
  ["img-full", { width: "100%", "object-fit": "contain" }],
  ["hidden", { overflow: "hidden" }],
  ["pointer", { cursor: "pointer" }],
  ["overflow-auto", { overflow: "auto" }],
  [
    "flex-between",
    {
      display: "flex",
      "justify-content": "space-between",
      "align-items": "center"
    }
  ],
  [
    "flex",
    {
      display: "flex",
      "align-items": "center"
    }
  ]
];
var shortcuts = [];

// vite.config.ts
import path from "path";
import { resolve } from "node:path";
import legacy from "file:///D:/project/iCloudStudioNewV3/node_modules/@vitejs/plugin-legacy/dist/index.mjs";
import dynamicImportVars from "file:///D:/project/iCloudStudioNewV3/node_modules/@rollup/plugin-dynamic-import-vars/dist/es/index.js";

// build/utils.ts
import dotenv from "file:///D:/project/iCloudStudioNewV3/node_modules/dotenv/lib/main.js";
function wrapperEnv(envConf) {
  const ret = {};
  for (const envName of Object.keys(envConf)) {
    let realName = envConf[envName].replace(/\\n/g, "\n");
    realName = realName === "true" ? true : realName === "false" ? false : realName;
    if (envName === "VITE_PORT") {
      realName = Number(realName);
    }
    if (envName === "VITE_PROXY" && realName) {
      try {
        realName = JSON.parse(realName.replace(/'/g, '"'));
      } catch (error) {
        realName = "";
      }
    }
    ret[envName] = realName;
    if (typeof realName === "string") {
      process.env[envName] = realName;
    } else if (typeof realName === "object") {
      process.env[envName] = JSON.stringify(realName);
    }
  }
  return ret;
}

// vite.config.ts
import viteCompression from "file:///D:/project/iCloudStudioNewV3/node_modules/vite-plugin-compression/dist/index.mjs";
var __vite_injected_original_dirname = "D:\\project\\iCloudStudioNewV3";
var root = process.cwd();
var pathResolve = (pathname) => resolve(root, ".", pathname);
var vite_config_default = ({ command, mode }) => {
  const root2 = process.cwd();
  const env = loadEnv(mode, root2);
  const viteEnv = wrapperEnv(env);
  const { VITE_PUBLIC_PATH, VITE_DROP_CONSOLE } = viteEnv;
  return {
    base: VITE_PUBLIC_PATH,
    server: {
      host: "0.0.0.0",
      // 默认是 localhost
      port: 5002,
      // 自定义端口
      strictPort: false,
      // 设为 true 时若端口已被占用则会直接退出，而不是尝试下一个可用端口
      open: false,
      // 启动后是否浏览器自动打开
      hmr: true,
      // 为开发服务启用热更新，默认是不启用热更新的
      proxy: {
        // 本地开发环境通过代理实现跨域，生产环境使用 nginx 转发
        "/basic-api": {
          target: "http://127.0.0.1:92/",
          // 后端服务实际地址
          ws: true,
          changeOrigin: true,
          secure: false,
          rewrite: (path2) => path2.replace(new RegExp(`^/basic-api`), "")
        }
      }
    },
    build: {
      // 不进行css的抽离操作
      // cssCodeSplit: false,
      target: "esnext",
      cssTarget: "chrome80",
      outDir: "dist",
      sourcemap: false,
      rollupOptions: {
        output: {
          chunkFileNames: "js/[name]-[hash].js",
          entryFileNames: "js/[name]-[hash].js",
          assetFileNames: "[ext]/[name]-[hash].[ext]",
          manualChunks(id) {
            if (id.includes("node_modules")) {
              return id.toString().split("node_modules/")[1].split("/")[0].toString();
            }
          }
        },
        plugins: [
          dynamicImportVars({
            // include 和 exclude 规则
            // include: /dist\/js\/lang\/.*\.js$/, // 匹配 dist/js/lang 目录下的 JavaScript 文件
            exclude: /node_modules/,
            warnOnError: true
          })
        ]
      },
      minify: "terser",
      //项目压缩 :boolean | 'terser' | 'esbuild'
      /**
       * 当 minify=“minify:'terser'” 解开注释
       * Uncomment when minify="minify:'terser'"
       */
      terserOptions: {
        compress: {
          keep_infinity: true,
          drop_console: VITE_DROP_CONSOLE
        }
      },
      // Turning off brotliSize display can slightly reduce packaging time
      chunkSizeWarningLimit: 2e3
    },
    esbuild: {
      pure: VITE_DROP_CONSOLE ? ["console.log", "debugger"] : []
    },
    plugins: [
      vue(),
      legacy({
        targets: ["ie>=11"],
        additionalLegacyPolyfills: ["regenerator-runtime/runtime"]
      }),
      Components({
        resolvers: [
          AntDesignVueResolver({
            importStyle: false
          })
        ]
      }),
      Unocss({
        // 使用Unocss
        presets: [presetUno(), presetAttributify(), presetIcons()],
        rules,
        shortcuts
      }),
      viteCompression({
        verbose: true,
        // 是否在控制台中输出压缩结果
        disable: false,
        threshold: 10240,
        // 如果体积大于阈值，将被压缩，单位为b，体积过小时请不要压缩，以免适得其反
        algorithm: "gzip",
        // 压缩算法，可选['gzip'，' brotliccompress '，'deflate '，'deflateRaw']
        ext: ".gz"
      })
      // visualizer({
      //   open: true, // 注意这里要设置为true，否则无效，如果存在本地服务端口，将在打包后自动展示
      //   gzipSize: true,
      //   brotliSize: true
      // })
    ],
    resolve: {
      extensions: [".js", ".jsx", ".ts", ".model.ts", ".tsx", ".json", ".vue"],
      alias: [
        {
          find: /@\//,
          replacement: pathResolve("src") + "/"
        },
        // #/xxxx => types/xxxx
        {
          find: /#\//,
          replacement: pathResolve("types") + "/"
        }
      ]
    },
    css: {
      preprocessorOptions: {
        less: {
          charset: false,
          additionalData: `@import "${path.resolve(
            __vite_injected_original_dirname,
            "./src/style/index.less"
          )}";`
        }
      }
    }
  };
};
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiLCAic3JjL3N0eWxlL3Vuby50cyIsICJidWlsZC91dGlscy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsiY29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2Rpcm5hbWUgPSBcIkQ6XFxcXHByb2plY3RcXFxcaUNsb3VkU3R1ZGlvTmV3VjNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIkQ6XFxcXHByb2plY3RcXFxcaUNsb3VkU3R1ZGlvTmV3VjNcXFxcdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0Q6L3Byb2plY3QvaUNsb3VkU3R1ZGlvTmV3VjMvdml0ZS5jb25maWcudHNcIjtpbXBvcnQgeyBDb25maWdFbnYsIFVzZXJDb25maWcsIGRlZmluZUNvbmZpZywgbG9hZEVudiB9IGZyb20gJ3ZpdGUnO1xyXG5pbXBvcnQgdnVlIGZyb20gJ0B2aXRlanMvcGx1Z2luLXZ1ZSc7XHJcbmltcG9ydCBDb21wb25lbnRzIGZyb20gJ3VucGx1Z2luLXZ1ZS1jb21wb25lbnRzL3ZpdGUnO1xyXG5pbXBvcnQgQXV0b0ltcG9ydCBmcm9tICd1bnBsdWdpbi1hdXRvLWltcG9ydC92aXRlJztcclxuaW1wb3J0IHtcclxuICBBbnREZXNpZ25WdWVSZXNvbHZlcixcclxuICBEZXZVaVJlc29sdmVyXHJcbn0gZnJvbSAndW5wbHVnaW4tdnVlLWNvbXBvbmVudHMvcmVzb2x2ZXJzJztcclxuLy8gXHU1RjE1XHU1MTY1VW5vY3NzXHJcbmltcG9ydCBVbm9jc3MgZnJvbSAndW5vY3NzL3ZpdGUnO1xyXG5pbXBvcnQgeyBwcmVzZXRVbm8sIHByZXNldEF0dHJpYnV0aWZ5LCBwcmVzZXRJY29ucyB9IGZyb20gJ3Vub2Nzcyc7XHJcbmltcG9ydCB7IHJ1bGVzLCBzaG9ydGN1dHMgfSBmcm9tICcuL3NyYy9zdHlsZS91bm8nO1xyXG5pbXBvcnQgcGF0aCBmcm9tICdwYXRoJztcclxuaW1wb3J0IHsgcmVzb2x2ZSB9IGZyb20gJ25vZGU6cGF0aCc7XHJcbmltcG9ydCBsZWdhY3kgZnJvbSAnQHZpdGVqcy9wbHVnaW4tbGVnYWN5JztcclxuaW1wb3J0IGR5bmFtaWNJbXBvcnRWYXJzIGZyb20gJ0Byb2xsdXAvcGx1Z2luLWR5bmFtaWMtaW1wb3J0LXZhcnMnO1xyXG5pbXBvcnQgeyB3cmFwcGVyRW52IH0gZnJvbSAnLi9idWlsZC91dGlscyc7XHJcbmltcG9ydCB2aXRlQ29tcHJlc3Npb24gZnJvbSAndml0ZS1wbHVnaW4tY29tcHJlc3Npb24nO1xyXG5cclxuY29uc3Qgcm9vdCA9IHByb2Nlc3MuY3dkKCk7XHJcbmNvbnN0IHBhdGhSZXNvbHZlID0gKHBhdGhuYW1lOiBzdHJpbmcpID0+IHJlc29sdmUocm9vdCwgJy4nLCBwYXRobmFtZSk7XHJcblxyXG4vLyBodHRwczovL3ZpdGVqcy5kZXYvY29uZmlnL1xyXG5leHBvcnQgZGVmYXVsdCAoeyBjb21tYW5kLCBtb2RlIH06IENvbmZpZ0Vudik6IFVzZXJDb25maWcgPT4ge1xyXG4gIGNvbnN0IHJvb3QgPSBwcm9jZXNzLmN3ZCgpO1xyXG5cclxuICBjb25zdCBlbnYgPSBsb2FkRW52KG1vZGUsIHJvb3QpO1xyXG5cclxuICAvLyBUaGUgYm9vbGVhbiB0eXBlIHJlYWQgYnkgbG9hZEVudiBpcyBhIHN0cmluZy4gVGhpcyBmdW5jdGlvbiBjYW4gYmUgY29udmVydGVkIHRvIGJvb2xlYW4gdHlwZVxyXG4gIGNvbnN0IHZpdGVFbnYgPSB3cmFwcGVyRW52KGVudik7XHJcblxyXG4gIGNvbnN0IHsgVklURV9QVUJMSUNfUEFUSCwgVklURV9EUk9QX0NPTlNPTEUgfSA9IHZpdGVFbnY7XHJcbiAgcmV0dXJuIHtcclxuICAgIGJhc2U6IFZJVEVfUFVCTElDX1BBVEgsXHJcbiAgICBzZXJ2ZXI6IHtcclxuICAgICAgaG9zdDogJzAuMC4wLjAnLCAvLyBcdTlFRDhcdThCQTRcdTY2MkYgbG9jYWxob3N0XHJcbiAgICAgIHBvcnQ6IDUwMDIsIC8vIFx1ODFFQVx1NUI5QVx1NEU0OVx1N0FFRlx1NTNFM1xyXG4gICAgICBzdHJpY3RQb3J0OiBmYWxzZSwgLy8gXHU4QkJFXHU0RTNBIHRydWUgXHU2NUY2XHU4MkU1XHU3QUVGXHU1M0UzXHU1REYyXHU4OEFCXHU1MzYwXHU3NTI4XHU1MjE5XHU0RjFBXHU3NkY0XHU2M0E1XHU5MDAwXHU1MUZBXHVGRjBDXHU4MDBDXHU0RTBEXHU2NjJGXHU1QzFEXHU4QkQ1XHU0RTBCXHU0RTAwXHU0RTJBXHU1M0VGXHU3NTI4XHU3QUVGXHU1M0UzXHJcbiAgICAgIG9wZW46IGZhbHNlLCAvLyBcdTU0MkZcdTUyQThcdTU0MEVcdTY2MkZcdTU0MjZcdTZENEZcdTg5QzhcdTU2NjhcdTgxRUFcdTUyQThcdTYyNTNcdTVGMDBcclxuICAgICAgaG1yOiB0cnVlLCAvLyBcdTRFM0FcdTVGMDBcdTUzRDFcdTY3MERcdTUyQTFcdTU0MkZcdTc1MjhcdTcwRURcdTY2RjRcdTY1QjBcdUZGMENcdTlFRDhcdThCQTRcdTY2MkZcdTRFMERcdTU0MkZcdTc1MjhcdTcwRURcdTY2RjRcdTY1QjBcdTc2ODRcclxuICAgICAgcHJveHk6IHtcclxuICAgICAgICAvLyBcdTY3MkNcdTU3MzBcdTVGMDBcdTUzRDFcdTczQUZcdTU4ODNcdTkwMUFcdThGQzdcdTRFRTNcdTc0MDZcdTVCOUVcdTczQjBcdThERThcdTU3REZcdUZGMENcdTc1MUZcdTRFQTdcdTczQUZcdTU4ODNcdTRGN0ZcdTc1MjggbmdpbnggXHU4RjZDXHU1M0QxXHJcbiAgICAgICAgJy9iYXNpYy1hcGknOiB7XHJcbiAgICAgICAgICB0YXJnZXQ6ICdodHRwOi8vMTI3LjAuMC4xOjkyLycsIC8vIFx1NTQwRVx1N0FFRlx1NjcwRFx1NTJBMVx1NUI5RVx1OTY0NVx1NTczMFx1NTc0MFxyXG4gICAgICAgICAgd3M6IHRydWUsXHJcbiAgICAgICAgICBjaGFuZ2VPcmlnaW46IHRydWUsXHJcbiAgICAgICAgICBzZWN1cmU6IGZhbHNlLFxyXG4gICAgICAgICAgcmV3cml0ZTogcGF0aCA9PiBwYXRoLnJlcGxhY2UobmV3IFJlZ0V4cChgXi9iYXNpYy1hcGlgKSwgJycpXHJcbiAgICAgICAgfVxyXG4gICAgICB9XHJcbiAgICB9LFxyXG4gICAgYnVpbGQ6IHtcclxuICAgICAgLy8gXHU0RTBEXHU4RkRCXHU4ODRDY3NzXHU3Njg0XHU2MkJEXHU3OUJCXHU2NENEXHU0RjVDXHJcbiAgICAgIC8vIGNzc0NvZGVTcGxpdDogZmFsc2UsXHJcbiAgICAgIHRhcmdldDogJ2VzbmV4dCcsXHJcbiAgICAgIGNzc1RhcmdldDogJ2Nocm9tZTgwJyxcclxuICAgICAgb3V0RGlyOiAnZGlzdCcsXHJcbiAgICAgIHNvdXJjZW1hcDogZmFsc2UsXHJcbiAgICAgIHJvbGx1cE9wdGlvbnM6IHtcclxuICAgICAgICBvdXRwdXQ6IHtcclxuICAgICAgICAgIGNodW5rRmlsZU5hbWVzOiAnanMvW25hbWVdLVtoYXNoXS5qcycsXHJcbiAgICAgICAgICBlbnRyeUZpbGVOYW1lczogJ2pzL1tuYW1lXS1baGFzaF0uanMnLFxyXG4gICAgICAgICAgYXNzZXRGaWxlTmFtZXM6ICdbZXh0XS9bbmFtZV0tW2hhc2hdLltleHRdJyxcclxuICAgICAgICAgIG1hbnVhbENodW5rcyhpZCkge1xyXG4gICAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJ25vZGVfbW9kdWxlcycpKSB7XHJcbiAgICAgICAgICAgICAgcmV0dXJuIGlkXHJcbiAgICAgICAgICAgICAgICAudG9TdHJpbmcoKVxyXG4gICAgICAgICAgICAgICAgLnNwbGl0KCdub2RlX21vZHVsZXMvJylbMV1cclxuICAgICAgICAgICAgICAgIC5zcGxpdCgnLycpWzBdXHJcbiAgICAgICAgICAgICAgICAudG9TdHJpbmcoKTtcclxuICAgICAgICAgICAgfVxyXG4gICAgICAgICAgfVxyXG4gICAgICAgIH0sXHJcbiAgICAgICAgcGx1Z2luczogW1xyXG4gICAgICAgICAgZHluYW1pY0ltcG9ydFZhcnMoe1xyXG4gICAgICAgICAgICAvLyBpbmNsdWRlIFx1NTQ4QyBleGNsdWRlIFx1ODlDNFx1NTIxOVxyXG4gICAgICAgICAgICAvLyBpbmNsdWRlOiAvZGlzdFxcL2pzXFwvbGFuZ1xcLy4qXFwuanMkLywgLy8gXHU1MzM5XHU5MTREIGRpc3QvanMvbGFuZyBcdTc2RUVcdTVGNTVcdTRFMEJcdTc2ODQgSmF2YVNjcmlwdCBcdTY1ODdcdTRFRjZcclxuICAgICAgICAgICAgZXhjbHVkZTogL25vZGVfbW9kdWxlcy8sXHJcbiAgICAgICAgICAgIHdhcm5PbkVycm9yOiB0cnVlXHJcbiAgICAgICAgICB9KVxyXG4gICAgICAgIF1cclxuICAgICAgfSxcclxuICAgICAgbWluaWZ5OiAndGVyc2VyJywgLy9cdTk4NzlcdTc2RUVcdTUzOEJcdTdGMjkgOmJvb2xlYW4gfCAndGVyc2VyJyB8ICdlc2J1aWxkJ1xyXG4gICAgICAvKipcclxuICAgICAgICogXHU1RjUzIG1pbmlmeT1cdTIwMUNtaW5pZnk6J3RlcnNlcidcdTIwMUQgXHU4OUUzXHU1RjAwXHU2Q0U4XHU5MUNBXHJcbiAgICAgICAqIFVuY29tbWVudCB3aGVuIG1pbmlmeT1cIm1pbmlmeTondGVyc2VyJ1wiXHJcbiAgICAgICAqL1xyXG4gICAgICB0ZXJzZXJPcHRpb25zOiB7XHJcbiAgICAgICAgY29tcHJlc3M6IHtcclxuICAgICAgICAgIGtlZXBfaW5maW5pdHk6IHRydWUsXHJcbiAgICAgICAgICBkcm9wX2NvbnNvbGU6IFZJVEVfRFJPUF9DT05TT0xFXHJcbiAgICAgICAgfVxyXG4gICAgICB9LFxyXG4gICAgICAvLyBUdXJuaW5nIG9mZiBicm90bGlTaXplIGRpc3BsYXkgY2FuIHNsaWdodGx5IHJlZHVjZSBwYWNrYWdpbmcgdGltZVxyXG4gICAgICBjaHVua1NpemVXYXJuaW5nTGltaXQ6IDIwMDBcclxuICAgIH0sXHJcbiAgICBlc2J1aWxkOiB7XHJcbiAgICAgIHB1cmU6IFZJVEVfRFJPUF9DT05TT0xFID8gWydjb25zb2xlLmxvZycsICdkZWJ1Z2dlciddIDogW11cclxuICAgIH0sXHJcbiAgICBwbHVnaW5zOiBbXHJcbiAgICAgIHZ1ZSgpLFxyXG4gICAgICBsZWdhY3koe1xyXG4gICAgICAgIHRhcmdldHM6IFsnaWU+PTExJ10sXHJcbiAgICAgICAgYWRkaXRpb25hbExlZ2FjeVBvbHlmaWxsczogWydyZWdlbmVyYXRvci1ydW50aW1lL3J1bnRpbWUnXVxyXG4gICAgICB9KSxcclxuICAgICAgQ29tcG9uZW50cyh7XHJcbiAgICAgICAgcmVzb2x2ZXJzOiBbXHJcbiAgICAgICAgICBBbnREZXNpZ25WdWVSZXNvbHZlcih7XHJcbiAgICAgICAgICAgIGltcG9ydFN0eWxlOiBmYWxzZVxyXG4gICAgICAgICAgfSlcclxuICAgICAgICBdXHJcbiAgICAgIH0pLFxyXG4gICAgICBVbm9jc3Moe1xyXG4gICAgICAgIC8vIFx1NEY3Rlx1NzUyOFVub2Nzc1xyXG4gICAgICAgIHByZXNldHM6IFtwcmVzZXRVbm8oKSwgcHJlc2V0QXR0cmlidXRpZnkoKSwgcHJlc2V0SWNvbnMoKV0sXHJcbiAgICAgICAgcnVsZXM6IHJ1bGVzLFxyXG4gICAgICAgIHNob3J0Y3V0czogc2hvcnRjdXRzXHJcbiAgICAgIH0pLFxyXG4gICAgICB2aXRlQ29tcHJlc3Npb24oe1xyXG4gICAgICAgIHZlcmJvc2U6IHRydWUsIC8vIFx1NjYyRlx1NTQyNlx1NTcyOFx1NjNBN1x1NTIzNlx1NTNGMFx1NEUyRFx1OEY5M1x1NTFGQVx1NTM4Qlx1N0YyOVx1N0VEM1x1Njc5Q1xyXG4gICAgICAgIGRpc2FibGU6IGZhbHNlLFxyXG4gICAgICAgIHRocmVzaG9sZDogMTAyNDAsIC8vIFx1NTk4Mlx1Njc5Q1x1NEY1M1x1NzlFRlx1NTkyN1x1NEU4RVx1OTYwOFx1NTAzQ1x1RkYwQ1x1NUMwNlx1ODhBQlx1NTM4Qlx1N0YyOVx1RkYwQ1x1NTM1NVx1NEY0RFx1NEUzQWJcdUZGMENcdTRGNTNcdTc5RUZcdThGQzdcdTVDMEZcdTY1RjZcdThCRjdcdTRFMERcdTg5ODFcdTUzOEJcdTdGMjlcdUZGMENcdTRFRTVcdTUxNERcdTkwMDJcdTVGOTdcdTUxNzZcdTUzQ0RcclxuICAgICAgICBhbGdvcml0aG06ICdnemlwJywgLy8gXHU1MzhCXHU3RjI5XHU3Qjk3XHU2Q0Q1XHVGRjBDXHU1M0VGXHU5MDA5WydnemlwJ1x1RkYwQycgYnJvdGxpY2NvbXByZXNzICdcdUZGMEMnZGVmbGF0ZSAnXHVGRjBDJ2RlZmxhdGVSYXcnXVxyXG4gICAgICAgIGV4dDogJy5neidcclxuICAgICAgfSlcclxuICAgICAgLy8gdmlzdWFsaXplcih7XHJcbiAgICAgIC8vICAgb3BlbjogdHJ1ZSwgLy8gXHU2Q0U4XHU2MTBGXHU4RkQ5XHU5MUNDXHU4OTgxXHU4QkJFXHU3RjZFXHU0RTNBdHJ1ZVx1RkYwQ1x1NTQyNlx1NTIxOVx1NjVFMFx1NjU0OFx1RkYwQ1x1NTk4Mlx1Njc5Q1x1NUI1OFx1NTcyOFx1NjcyQ1x1NTczMFx1NjcwRFx1NTJBMVx1N0FFRlx1NTNFM1x1RkYwQ1x1NUMwNlx1NTcyOFx1NjI1M1x1NTMwNVx1NTQwRVx1ODFFQVx1NTJBOFx1NUM1NVx1NzkzQVxyXG4gICAgICAvLyAgIGd6aXBTaXplOiB0cnVlLFxyXG4gICAgICAvLyAgIGJyb3RsaVNpemU6IHRydWVcclxuICAgICAgLy8gfSlcclxuICAgIF0sXHJcbiAgICByZXNvbHZlOiB7XHJcbiAgICAgIGV4dGVuc2lvbnM6IFsnLmpzJywgJy5qc3gnLCAnLnRzJywgJy5tb2RlbC50cycsICcudHN4JywgJy5qc29uJywgJy52dWUnXSxcclxuICAgICAgYWxpYXM6IFtcclxuICAgICAgICB7XHJcbiAgICAgICAgICBmaW5kOiAvQFxcLy8sXHJcbiAgICAgICAgICByZXBsYWNlbWVudDogcGF0aFJlc29sdmUoJ3NyYycpICsgJy8nXHJcbiAgICAgICAgfSxcclxuICAgICAgICAvLyAjL3h4eHggPT4gdHlwZXMveHh4eFxyXG4gICAgICAgIHtcclxuICAgICAgICAgIGZpbmQ6IC8jXFwvLyxcclxuICAgICAgICAgIHJlcGxhY2VtZW50OiBwYXRoUmVzb2x2ZSgndHlwZXMnKSArICcvJ1xyXG4gICAgICAgIH1cclxuICAgICAgXVxyXG4gICAgfSxcclxuICAgIGNzczoge1xyXG4gICAgICBwcmVwcm9jZXNzb3JPcHRpb25zOiB7XHJcbiAgICAgICAgbGVzczoge1xyXG4gICAgICAgICAgY2hhcnNldDogZmFsc2UsXHJcbiAgICAgICAgICBhZGRpdGlvbmFsRGF0YTogYEBpbXBvcnQgXCIke3BhdGgucmVzb2x2ZShcclxuICAgICAgICAgICAgX19kaXJuYW1lLFxyXG4gICAgICAgICAgICAnLi9zcmMvc3R5bGUvaW5kZXgubGVzcydcclxuICAgICAgICAgICl9XCI7YFxyXG4gICAgICAgIH1cclxuICAgICAgfVxyXG4gICAgfVxyXG4gIH07XHJcbn07XHJcbiIsICJjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZGlybmFtZSA9IFwiRDpcXFxccHJvamVjdFxcXFxpQ2xvdWRTdHVkaW9OZXdWM1xcXFxzcmNcXFxcc3R5bGVcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIkQ6XFxcXHByb2plY3RcXFxcaUNsb3VkU3R1ZGlvTmV3VjNcXFxcc3JjXFxcXHN0eWxlXFxcXHVuby50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vRDovcHJvamVjdC9pQ2xvdWRTdHVkaW9OZXdWMy9zcmMvc3R5bGUvdW5vLnRzXCI7aW1wb3J0IHR5cGUgeyBSdWxlLCBVc2VyU2hvcnRjdXRzIH0gZnJvbSAndW5vY3NzJztcclxuXHJcbmV4cG9ydCBjb25zdCBydWxlczogUnVsZVtdID0gW1xyXG4gIFsvXmZvbnQtc2l6ZS0oW1xcLlxcZF0rKSQvLCAoW18sIG51bV0pID0+ICh7ICdmb250LXNpemUnOiBgJHtudW19cHhgIH0pXSxcclxuICBbL15tLShbXFwuXFxkXSspJC8sIChbXywgbnVtXSkgPT4gKHsgbWFyZ2luOiBgJHtudW19cHhgIH0pXSxcclxuICBbL15tLXItKFtcXC5cXGRdKykkLywgKFtfLCBudW1dKSA9PiAoeyAnbWFyZ2luLXJpZ2h0JzogYCR7bnVtfXB4YCB9KV0sXHJcbiAgWy9ebS1iLShbXFwuXFxkXSspJC8sIChbXywgbnVtXSkgPT4gKHsgJ21hcmdpbi1ib3R0b20nOiBgJHtudW19cHhgIH0pXSxcclxuICBbL15tLXQtKFtcXC5cXGRdKykkLywgKFtfLCBudW1dKSA9PiAoeyAnbWFyZ2luLXRvcCc6IGAke251bX1weGAgfSldLFxyXG4gIFsvXm0tbC0oW1xcLlxcZF0rKSQvLCAoW18sIG51bV0pID0+ICh7ICdtYXJnaW4tbGVmdCc6IGAke251bX1weGAgfSldLFxyXG4gIFsvXnAtKFtcXC5cXGRdKykkLywgKFtfLCBudW1dKSA9PiAoeyBwYWRkaW5nOiBgJHtudW19cHhgIH0pXSxcclxuICBbL15wLXQtKFtcXC5cXGRdKykkLywgKFtfLCBudW1dKSA9PiAoeyAncGFkZGluZy10b3AnOiBgJHtudW19cHhgIH0pXSxcclxuICBbL15oZWlnaHQtKFtcXC5cXGRdKykkLywgKFtfLCBudW1dKSA9PiAoeyBoZWlnaHQ6IGAke251bX12aGAgfSldLFxyXG4gIFsvXndpZHRoLShbXFwuXFxkXSspJC8sIChbXywgbnVtXSkgPT4gKHsgd2lkdGg6IGAke251bX1weGAgfSldLFxyXG4gIFtcclxuICAgICdkaXYtZnVsbCcsXHJcbiAgICB7IHdpZHRoOiAnMTAwJScsIGhlaWdodDogJzEwMCUnLCBtYXJnaW46ICcwcHgnLCBwYWRkaW5nOiAnMHB4JyB9XHJcbiAgXSxcclxuICBbJ3NjcmVlbi1mdWxsJywgeyB3aWR0aDogJzEwMHZ3JywgaGVpZ2h0OiAnMTAwdmgnIH1dLFxyXG4gIFsnaW1nLWZ1bGwnLCB7IHdpZHRoOiAnMTAwJScsICdvYmplY3QtZml0JzogJ2NvbnRhaW4nIH1dLFxyXG4gIFsnaGlkZGVuJywgeyBvdmVyZmxvdzogJ2hpZGRlbicgfV0sXHJcbiAgWydwb2ludGVyJywgeyBjdXJzb3I6ICdwb2ludGVyJyB9XSxcclxuICBbJ292ZXJmbG93LWF1dG8nLCB7IG92ZXJmbG93OiAnYXV0bycgfV0sXHJcbiAgW1xyXG4gICAgJ2ZsZXgtYmV0d2VlbicsXHJcbiAgICB7XHJcbiAgICAgIGRpc3BsYXk6ICdmbGV4JyxcclxuICAgICAgJ2p1c3RpZnktY29udGVudCc6ICdzcGFjZS1iZXR3ZWVuJyxcclxuICAgICAgJ2FsaWduLWl0ZW1zJzogJ2NlbnRlcidcclxuICAgIH1cclxuICBdLFxyXG4gIFtcclxuICAgICdmbGV4JyxcclxuICAgIHtcclxuICAgICAgZGlzcGxheTogJ2ZsZXgnLFxyXG4gICAgICAnYWxpZ24taXRlbXMnOiAnY2VudGVyJ1xyXG4gICAgfVxyXG4gIF1cclxuXTtcclxuXHJcbmV4cG9ydCBjb25zdCBzaG9ydGN1dHM6IFVzZXJTaG9ydGN1dHMgPSBbXTtcclxuIiwgImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJEOlxcXFxwcm9qZWN0XFxcXGlDbG91ZFN0dWRpb05ld1YzXFxcXGJ1aWxkXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJEOlxcXFxwcm9qZWN0XFxcXGlDbG91ZFN0dWRpb05ld1YzXFxcXGJ1aWxkXFxcXHV0aWxzLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9EOi9wcm9qZWN0L2lDbG91ZFN0dWRpb05ld1YzL2J1aWxkL3V0aWxzLnRzXCI7aW1wb3J0IGZzIGZyb20gJ2ZzJztcclxuaW1wb3J0IHBhdGggZnJvbSAncGF0aCc7XHJcbmltcG9ydCBkb3RlbnYgZnJvbSAnZG90ZW52JztcclxuXHJcbmV4cG9ydCBmdW5jdGlvbiBpc0RldkZuKG1vZGU6IHN0cmluZyk6IGJvb2xlYW4ge1xyXG4gIHJldHVybiBtb2RlID09PSAnZGV2ZWxvcG1lbnQnO1xyXG59XHJcblxyXG5leHBvcnQgZnVuY3Rpb24gaXNQcm9kRm4obW9kZTogc3RyaW5nKTogYm9vbGVhbiB7XHJcbiAgcmV0dXJuIG1vZGUgPT09ICdwcm9kdWN0aW9uJztcclxufVxyXG5cclxuLyoqXHJcbiAqIFdoZXRoZXIgdG8gZ2VuZXJhdGUgcGFja2FnZSBwcmV2aWV3XHJcbiAqL1xyXG5leHBvcnQgZnVuY3Rpb24gaXNSZXBvcnRNb2RlKCk6IGJvb2xlYW4ge1xyXG4gIHJldHVybiBwcm9jZXNzLmVudi5SRVBPUlQgPT09ICd0cnVlJztcclxufVxyXG5cclxuLy8gUmVhZCBhbGwgZW52aXJvbm1lbnQgdmFyaWFibGUgY29uZmlndXJhdGlvbiBmaWxlcyB0byBwcm9jZXNzLmVudlxyXG5leHBvcnQgZnVuY3Rpb24gd3JhcHBlckVudihlbnZDb25mOiBSZWNvcmRhYmxlKTogVml0ZUVudiB7XHJcbiAgY29uc3QgcmV0OiBhbnkgPSB7fTtcclxuXHJcbiAgZm9yIChjb25zdCBlbnZOYW1lIG9mIE9iamVjdC5rZXlzKGVudkNvbmYpKSB7XHJcbiAgICBsZXQgcmVhbE5hbWUgPSBlbnZDb25mW2Vudk5hbWVdLnJlcGxhY2UoL1xcXFxuL2csICdcXG4nKTtcclxuICAgIHJlYWxOYW1lID0gcmVhbE5hbWUgPT09ICd0cnVlJyA/IHRydWUgOiByZWFsTmFtZSA9PT0gJ2ZhbHNlJyA/IGZhbHNlIDogcmVhbE5hbWU7XHJcblxyXG4gICAgaWYgKGVudk5hbWUgPT09ICdWSVRFX1BPUlQnKSB7XHJcbiAgICAgIHJlYWxOYW1lID0gTnVtYmVyKHJlYWxOYW1lKTtcclxuICAgIH1cclxuICAgIGlmIChlbnZOYW1lID09PSAnVklURV9QUk9YWScgJiYgcmVhbE5hbWUpIHtcclxuICAgICAgdHJ5IHtcclxuICAgICAgICByZWFsTmFtZSA9IEpTT04ucGFyc2UocmVhbE5hbWUucmVwbGFjZSgvJy9nLCAnXCInKSk7XHJcbiAgICAgIH0gY2F0Y2ggKGVycm9yKSB7XHJcbiAgICAgICAgcmVhbE5hbWUgPSAnJztcclxuICAgICAgfVxyXG4gICAgfVxyXG4gICAgcmV0W2Vudk5hbWVdID0gcmVhbE5hbWU7XHJcbiAgICBpZiAodHlwZW9mIHJlYWxOYW1lID09PSAnc3RyaW5nJykge1xyXG4gICAgICBwcm9jZXNzLmVudltlbnZOYW1lXSA9IHJlYWxOYW1lO1xyXG4gICAgfSBlbHNlIGlmICh0eXBlb2YgcmVhbE5hbWUgPT09ICdvYmplY3QnKSB7XHJcbiAgICAgIHByb2Nlc3MuZW52W2Vudk5hbWVdID0gSlNPTi5zdHJpbmdpZnkocmVhbE5hbWUpO1xyXG4gICAgfVxyXG4gIH1cclxuICByZXR1cm4gcmV0O1xyXG59XHJcblxyXG4vKipcclxuICogXHU4M0I3XHU1M0Q2XHU1RjUzXHU1MjREXHU3M0FGXHU1ODgzXHU0RTBCXHU3NTFGXHU2NTQ4XHU3Njg0XHU5MTREXHU3RjZFXHU2NTg3XHU0RUY2XHU1NDBEXHJcbiAqL1xyXG5mdW5jdGlvbiBnZXRDb25mRmlsZXMoKSB7XHJcbiAgY29uc3Qgc2NyaXB0ID0gcHJvY2Vzcy5lbnYubnBtX2xpZmVjeWNsZV9zY3JpcHQ7XHJcbiAgY29uc3QgcmVnID0gbmV3IFJlZ0V4cCgnLS1tb2RlIChbYS16X1xcXFxkXSspJyk7XHJcbiAgY29uc3QgcmVzdWx0ID0gcmVnLmV4ZWMoc2NyaXB0IGFzIHN0cmluZykgYXMgYW55O1xyXG4gIGlmIChyZXN1bHQpIHtcclxuICAgIGNvbnN0IG1vZGUgPSByZXN1bHRbMV0gYXMgc3RyaW5nO1xyXG4gICAgcmV0dXJuIFsnLmVudicsIGAuZW52LiR7bW9kZX1gXTtcclxuICB9XHJcbiAgcmV0dXJuIFsnLmVudicsICcuZW52LnByb2R1Y3Rpb24nXTtcclxufVxyXG5cclxuLyoqXHJcbiAqIEdldCB0aGUgZW52aXJvbm1lbnQgdmFyaWFibGVzIHN0YXJ0aW5nIHdpdGggdGhlIHNwZWNpZmllZCBwcmVmaXhcclxuICogQHBhcmFtIG1hdGNoIHByZWZpeFxyXG4gKiBAcGFyYW0gY29uZkZpbGVzIGV4dFxyXG4gKi9cclxuZXhwb3J0IGZ1bmN0aW9uIGdldEVudkNvbmZpZyhtYXRjaCA9ICdWSVRFX0dMT0JfJywgY29uZkZpbGVzID0gZ2V0Q29uZkZpbGVzKCkpIHtcclxuICBsZXQgZW52Q29uZmlnID0ge307XHJcbiAgY29uZkZpbGVzLmZvckVhY2goKGl0ZW0pID0+IHtcclxuICAgIHRyeSB7XHJcbiAgICAgIGNvbnN0IGVudiA9IGRvdGVudi5wYXJzZShmcy5yZWFkRmlsZVN5bmMocGF0aC5yZXNvbHZlKHByb2Nlc3MuY3dkKCksIGl0ZW0pKSk7XHJcbiAgICAgIGVudkNvbmZpZyA9IHsgLi4uZW52Q29uZmlnLCAuLi5lbnYgfTtcclxuICAgIH0gY2F0Y2ggKGUpIHtcclxuICAgICAgY29uc29sZS5lcnJvcihgRXJyb3IgaW4gcGFyc2luZyAke2l0ZW19YCwgZSk7XHJcbiAgICB9XHJcbiAgfSk7XHJcbiAgY29uc3QgcmVnID0gbmV3IFJlZ0V4cChgXigke21hdGNofSlgKTtcclxuICBPYmplY3Qua2V5cyhlbnZDb25maWcpLmZvckVhY2goKGtleSkgPT4ge1xyXG4gICAgaWYgKCFyZWcudGVzdChrZXkpKSB7XHJcbiAgICAgIFJlZmxlY3QuZGVsZXRlUHJvcGVydHkoZW52Q29uZmlnLCBrZXkpO1xyXG4gICAgfVxyXG4gIH0pO1xyXG4gIHJldHVybiBlbnZDb25maWc7XHJcbn1cclxuXHJcbi8qKlxyXG4gKiBHZXQgdXNlciByb290IGRpcmVjdG9yeVxyXG4gKiBAcGFyYW0gZGlyIGZpbGUgcGF0aFxyXG4gKi9cclxuZXhwb3J0IGZ1bmN0aW9uIGdldFJvb3RQYXRoKC4uLmRpcjogc3RyaW5nW10pIHtcclxuICByZXR1cm4gcGF0aC5yZXNvbHZlKHByb2Nlc3MuY3dkKCksIC4uLmRpcik7XHJcbn1cclxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUE0USxTQUE4QyxlQUFlO0FBQ3pVLE9BQU8sU0FBUztBQUNoQixPQUFPLGdCQUFnQjtBQUV2QjtBQUFBLEVBQ0U7QUFBQSxPQUVLO0FBRVAsT0FBTyxZQUFZO0FBQ25CLFNBQVMsV0FBVyxtQkFBbUIsbUJBQW1COzs7QUNSbkQsSUFBTSxRQUFnQjtBQUFBLEVBQzNCLENBQUMseUJBQXlCLENBQUMsQ0FBQyxHQUFHLEdBQUcsT0FBTyxFQUFFLGFBQWEsR0FBRyxHQUFHLEtBQUssRUFBRTtBQUFBLEVBQ3JFLENBQUMsaUJBQWlCLENBQUMsQ0FBQyxHQUFHLEdBQUcsT0FBTyxFQUFFLFFBQVEsR0FBRyxHQUFHLEtBQUssRUFBRTtBQUFBLEVBQ3hELENBQUMsbUJBQW1CLENBQUMsQ0FBQyxHQUFHLEdBQUcsT0FBTyxFQUFFLGdCQUFnQixHQUFHLEdBQUcsS0FBSyxFQUFFO0FBQUEsRUFDbEUsQ0FBQyxtQkFBbUIsQ0FBQyxDQUFDLEdBQUcsR0FBRyxPQUFPLEVBQUUsaUJBQWlCLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUNuRSxDQUFDLG1CQUFtQixDQUFDLENBQUMsR0FBRyxHQUFHLE9BQU8sRUFBRSxjQUFjLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUNoRSxDQUFDLG1CQUFtQixDQUFDLENBQUMsR0FBRyxHQUFHLE9BQU8sRUFBRSxlQUFlLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUNqRSxDQUFDLGlCQUFpQixDQUFDLENBQUMsR0FBRyxHQUFHLE9BQU8sRUFBRSxTQUFTLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUN6RCxDQUFDLG1CQUFtQixDQUFDLENBQUMsR0FBRyxHQUFHLE9BQU8sRUFBRSxlQUFlLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUNqRSxDQUFDLHNCQUFzQixDQUFDLENBQUMsR0FBRyxHQUFHLE9BQU8sRUFBRSxRQUFRLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUM3RCxDQUFDLHFCQUFxQixDQUFDLENBQUMsR0FBRyxHQUFHLE9BQU8sRUFBRSxPQUFPLEdBQUcsR0FBRyxLQUFLLEVBQUU7QUFBQSxFQUMzRDtBQUFBLElBQ0U7QUFBQSxJQUNBLEVBQUUsT0FBTyxRQUFRLFFBQVEsUUFBUSxRQUFRLE9BQU8sU0FBUyxNQUFNO0FBQUEsRUFDakU7QUFBQSxFQUNBLENBQUMsZUFBZSxFQUFFLE9BQU8sU0FBUyxRQUFRLFFBQVEsQ0FBQztBQUFBLEVBQ25ELENBQUMsWUFBWSxFQUFFLE9BQU8sUUFBUSxjQUFjLFVBQVUsQ0FBQztBQUFBLEVBQ3ZELENBQUMsVUFBVSxFQUFFLFVBQVUsU0FBUyxDQUFDO0FBQUEsRUFDakMsQ0FBQyxXQUFXLEVBQUUsUUFBUSxVQUFVLENBQUM7QUFBQSxFQUNqQyxDQUFDLGlCQUFpQixFQUFFLFVBQVUsT0FBTyxDQUFDO0FBQUEsRUFDdEM7QUFBQSxJQUNFO0FBQUEsSUFDQTtBQUFBLE1BQ0UsU0FBUztBQUFBLE1BQ1QsbUJBQW1CO0FBQUEsTUFDbkIsZUFBZTtBQUFBLElBQ2pCO0FBQUEsRUFDRjtBQUFBLEVBQ0E7QUFBQSxJQUNFO0FBQUEsSUFDQTtBQUFBLE1BQ0UsU0FBUztBQUFBLE1BQ1QsZUFBZTtBQUFBLElBQ2pCO0FBQUEsRUFDRjtBQUNGO0FBRU8sSUFBTSxZQUEyQixDQUFDOzs7QUQzQnpDLE9BQU8sVUFBVTtBQUNqQixTQUFTLGVBQWU7QUFDeEIsT0FBTyxZQUFZO0FBQ25CLE9BQU8sdUJBQXVCOzs7QUViOUIsT0FBTyxZQUFZO0FBa0JaLFNBQVMsV0FBVyxTQUE4QjtBQUN2RCxRQUFNLE1BQVcsQ0FBQztBQUVsQixhQUFXLFdBQVcsT0FBTyxLQUFLLE9BQU8sR0FBRztBQUMxQyxRQUFJLFdBQVcsUUFBUSxPQUFPLEVBQUUsUUFBUSxRQUFRLElBQUk7QUFDcEQsZUFBVyxhQUFhLFNBQVMsT0FBTyxhQUFhLFVBQVUsUUFBUTtBQUV2RSxRQUFJLFlBQVksYUFBYTtBQUMzQixpQkFBVyxPQUFPLFFBQVE7QUFBQSxJQUM1QjtBQUNBLFFBQUksWUFBWSxnQkFBZ0IsVUFBVTtBQUN4QyxVQUFJO0FBQ0YsbUJBQVcsS0FBSyxNQUFNLFNBQVMsUUFBUSxNQUFNLEdBQUcsQ0FBQztBQUFBLE1BQ25ELFNBQVMsT0FBTztBQUNkLG1CQUFXO0FBQUEsTUFDYjtBQUFBLElBQ0Y7QUFDQSxRQUFJLE9BQU8sSUFBSTtBQUNmLFFBQUksT0FBTyxhQUFhLFVBQVU7QUFDaEMsY0FBUSxJQUFJLE9BQU8sSUFBSTtBQUFBLElBQ3pCLFdBQVcsT0FBTyxhQUFhLFVBQVU7QUFDdkMsY0FBUSxJQUFJLE9BQU8sSUFBSSxLQUFLLFVBQVUsUUFBUTtBQUFBLElBQ2hEO0FBQUEsRUFDRjtBQUNBLFNBQU87QUFDVDs7O0FGNUJBLE9BQU8scUJBQXFCO0FBakI1QixJQUFNLG1DQUFtQztBQW1CekMsSUFBTSxPQUFPLFFBQVEsSUFBSTtBQUN6QixJQUFNLGNBQWMsQ0FBQyxhQUFxQixRQUFRLE1BQU0sS0FBSyxRQUFRO0FBR3JFLElBQU8sc0JBQVEsQ0FBQyxFQUFFLFNBQVMsS0FBSyxNQUE2QjtBQUMzRCxRQUFNQSxRQUFPLFFBQVEsSUFBSTtBQUV6QixRQUFNLE1BQU0sUUFBUSxNQUFNQSxLQUFJO0FBRzlCLFFBQU0sVUFBVSxXQUFXLEdBQUc7QUFFOUIsUUFBTSxFQUFFLGtCQUFrQixrQkFBa0IsSUFBSTtBQUNoRCxTQUFPO0FBQUEsSUFDTCxNQUFNO0FBQUEsSUFDTixRQUFRO0FBQUEsTUFDTixNQUFNO0FBQUE7QUFBQSxNQUNOLE1BQU07QUFBQTtBQUFBLE1BQ04sWUFBWTtBQUFBO0FBQUEsTUFDWixNQUFNO0FBQUE7QUFBQSxNQUNOLEtBQUs7QUFBQTtBQUFBLE1BQ0wsT0FBTztBQUFBO0FBQUEsUUFFTCxjQUFjO0FBQUEsVUFDWixRQUFRO0FBQUE7QUFBQSxVQUNSLElBQUk7QUFBQSxVQUNKLGNBQWM7QUFBQSxVQUNkLFFBQVE7QUFBQSxVQUNSLFNBQVMsQ0FBQUMsVUFBUUEsTUFBSyxRQUFRLElBQUksT0FBTyxhQUFhLEdBQUcsRUFBRTtBQUFBLFFBQzdEO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBLE9BQU87QUFBQTtBQUFBO0FBQUEsTUFHTCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxRQUFRO0FBQUEsTUFDUixXQUFXO0FBQUEsTUFDWCxlQUFlO0FBQUEsUUFDYixRQUFRO0FBQUEsVUFDTixnQkFBZ0I7QUFBQSxVQUNoQixnQkFBZ0I7QUFBQSxVQUNoQixnQkFBZ0I7QUFBQSxVQUNoQixhQUFhLElBQUk7QUFDZixnQkFBSSxHQUFHLFNBQVMsY0FBYyxHQUFHO0FBQy9CLHFCQUFPLEdBQ0osU0FBUyxFQUNULE1BQU0sZUFBZSxFQUFFLENBQUMsRUFDeEIsTUFBTSxHQUFHLEVBQUUsQ0FBQyxFQUNaLFNBQVM7QUFBQSxZQUNkO0FBQUEsVUFDRjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLFNBQVM7QUFBQSxVQUNQLGtCQUFrQjtBQUFBO0FBQUE7QUFBQSxZQUdoQixTQUFTO0FBQUEsWUFDVCxhQUFhO0FBQUEsVUFDZixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsTUFLUixlQUFlO0FBQUEsUUFDYixVQUFVO0FBQUEsVUFDUixlQUFlO0FBQUEsVUFDZixjQUFjO0FBQUEsUUFDaEI7QUFBQSxNQUNGO0FBQUE7QUFBQSxNQUVBLHVCQUF1QjtBQUFBLElBQ3pCO0FBQUEsSUFDQSxTQUFTO0FBQUEsTUFDUCxNQUFNLG9CQUFvQixDQUFDLGVBQWUsVUFBVSxJQUFJLENBQUM7QUFBQSxJQUMzRDtBQUFBLElBQ0EsU0FBUztBQUFBLE1BQ1AsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLFFBQ0wsU0FBUyxDQUFDLFFBQVE7QUFBQSxRQUNsQiwyQkFBMkIsQ0FBQyw2QkFBNkI7QUFBQSxNQUMzRCxDQUFDO0FBQUEsTUFDRCxXQUFXO0FBQUEsUUFDVCxXQUFXO0FBQUEsVUFDVCxxQkFBcUI7QUFBQSxZQUNuQixhQUFhO0FBQUEsVUFDZixDQUFDO0FBQUEsUUFDSDtBQUFBLE1BQ0YsQ0FBQztBQUFBLE1BQ0QsT0FBTztBQUFBO0FBQUEsUUFFTCxTQUFTLENBQUMsVUFBVSxHQUFHLGtCQUFrQixHQUFHLFlBQVksQ0FBQztBQUFBLFFBQ3pEO0FBQUEsUUFDQTtBQUFBLE1BQ0YsQ0FBQztBQUFBLE1BQ0QsZ0JBQWdCO0FBQUEsUUFDZCxTQUFTO0FBQUE7QUFBQSxRQUNULFNBQVM7QUFBQSxRQUNULFdBQVc7QUFBQTtBQUFBLFFBQ1gsV0FBVztBQUFBO0FBQUEsUUFDWCxLQUFLO0FBQUEsTUFDUCxDQUFDO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBLElBTUg7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLFlBQVksQ0FBQyxPQUFPLFFBQVEsT0FBTyxhQUFhLFFBQVEsU0FBUyxNQUFNO0FBQUEsTUFDdkUsT0FBTztBQUFBLFFBQ0w7QUFBQSxVQUNFLE1BQU07QUFBQSxVQUNOLGFBQWEsWUFBWSxLQUFLLElBQUk7QUFBQSxRQUNwQztBQUFBO0FBQUEsUUFFQTtBQUFBLFVBQ0UsTUFBTTtBQUFBLFVBQ04sYUFBYSxZQUFZLE9BQU8sSUFBSTtBQUFBLFFBQ3RDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBLEtBQUs7QUFBQSxNQUNILHFCQUFxQjtBQUFBLFFBQ25CLE1BQU07QUFBQSxVQUNKLFNBQVM7QUFBQSxVQUNULGdCQUFnQixZQUFZLEtBQUs7QUFBQSxZQUMvQjtBQUFBLFlBQ0E7QUFBQSxVQUNGLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQ0Y7IiwKICAibmFtZXMiOiBbInJvb3QiLCAicGF0aCJdCn0K
