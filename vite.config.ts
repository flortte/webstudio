import { type ConfigEnv, type UserConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import Components from "unplugin-vue-components/vite";
import { AntDesignVueResolver } from "unplugin-vue-components/resolvers";
// 引入Unocss
import Unocss from "unocss/vite";
import { presetWind3, presetAttributify, presetIcons } from "unocss";
import { rules, shortcuts } from "./src/style/uno";
import { resolve } from "node:path";
import { wrapperEnv } from "./build/utils";
import { lazyImport, VxeResolver } from "vite-plugin-lazy-import";

const root = process.cwd();
const pathResolve = (pathname: string) => resolve(root, ".", pathname);

// https://vitejs.dev/config/
export default ({ command, mode }: ConfigEnv): UserConfig => {
  const root = process.cwd();

  const env = loadEnv(mode, root);

  // The boolean type read by loadEnv is a string. This function can be converted to boolean type
  const viteEnv = wrapperEnv(env);

  const { VITE_PUBLIC_PATH, VITE_DROP_CONSOLE } = viteEnv;
  return {
    base: VITE_PUBLIC_PATH,
    optimizeDeps: {
      include: ["@iconify/vue", "ant-design-x-vue"]
    },
    server: {
      host: "0.0.0.0", // 默认是 localhost
      port: 5002, // 自定义端口
      strictPort: false, // 设为 true 时若端口已被占用则会直接退出，而不是尝试下一个可用端口
      open: false, // 启动后是否浏览器自动打开
      hmr: true, // 为开发服务启用热更新，默认是不启用热更新的
      proxy: {
        // 本地开发环境通过代理实现跨域，生产环境使用 nginx 转发
        "/basic-api": {
          target: "http://127.0.0.1:92/", // 后端服务实际地址
          ws: true,
          changeOrigin: true,
          secure: false,
          rewrite: path => path.replace(new RegExp(`^/basic-api`), "")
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
      rolldownOptions: {
        treeshake: {
          manualPureFunctions: VITE_DROP_CONSOLE ? ["console.log"] : []
        },
        output: {
          chunkFileNames: "js/[name]-[hash].js",
          entryFileNames: "js/[name]-[hash].js",
          assetFileNames: "[ext]/[name]-[hash].[ext]",
          comments: { legal: true },
          minify: { codegen: { legalComments: "inline" } },
          codeSplitting: {
            groups: [
              {
                name(id) {
                  if (id.includes("node_modules")) {
                    if (id.includes("ant-design-vue") || id.includes("@ant-design")) {
                      return "ant-design";
                    }
                    if (id.includes("vxe-table") || id.includes("vxe-pc-ui") || id.includes("xe-utils")) {
                      return "vxe-table";
                    }
                    if (id.includes("codemirror")) {
                      return "code-editor";
                    }
                    if (id.includes("vue") || id.includes("pinia")) {
                      return "vue-vendor";
                    }
                    return "vendor";
                  }
                }
              }
            ]
          }
        }
      },
      chunkSizeWarningLimit: 2000
    },
    plugins: [
      vue(),
      Components({
        resolvers: [
          AntDesignVueResolver({
            importStyle: false
          })
        ]
      }),
      Unocss({
        // 使用Unocss
        presets: [presetWind3(), presetAttributify(), presetIcons()],
        rules: rules,
        shortcuts: shortcuts
      }),
      lazyImport({
        resolvers: [
          VxeResolver({
            libraryName: "vxe-pc-ui"
          }),
          VxeResolver({
            libraryName: "vxe-table"
          })
        ]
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
          additionalData: `@import "${pathResolve("src/style/index.less")}";`
        }
      }
    }
  };
};
