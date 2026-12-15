// Pure parsing helpers (no `vscode` import), so they can be unit-tested and
// reused by the screenshot/check scripts outside VS Code.
import postcss from "postcss";
import { load } from "cheerio";
import { Element } from "domhandler";

const BOX_PROPS = {
  width: "width",
  height: "height",
  margin: "margin",
  padding: "padding",
  marginTop: "margin-top",
  marginBottom: "margin-bottom",
  marginLeft: "margin-left",
  marginRight: "margin-right",
  paddingTop: "padding-top",
  paddingBottom: "padding-bottom",
  paddingLeft: "padding-left",
  paddingRight: "padding-right",
  left: "left",
  right: "right",
  top: "top",
  bottom: "bottom",
} as const;

type BoxKey = keyof typeof BOX_PROPS;

/** One CSS rule: its selector, z-index and box properties, as raw strings ("0" if unset). */
export type ZIndexRule = { selector: string; value: string } & Record<BoxKey, string>;

/** One HTML element with the numbers of the rule that matched it (all 0 if none). */
export type HtmlNode = { tag: string; id: string; classList: string[]; zIndex: number } & Record<
  BoxKey,
  number
>;

/** Every rule in the stylesheet, with its z-index ("0" if the rule has none). */
export function parseZIndexRules(cssText: string): ZIndexRule[] {
  const rules: ZIndexRule[] = [];
  postcss.parse(cssText).walkRules((rule) => {
    const entry = { selector: rule.selector, value: "0" } as ZIndexRule;
    for (const key of Object.keys(BOX_PROPS) as BoxKey[]) {
      entry[key] = "0";
    }
    rule.walkDecls((decl) => {
      if (decl.prop === "z-index") {
        entry.value = decl.value;
        return;
      }
      const key = (Object.keys(BOX_PROPS) as BoxKey[]).find((k) => BOX_PROPS[k] === decl.prop);
      if (key) {
        entry[key] = decl.value;
      }
    });
    rules.push(entry);
  });
  return rules;
}

/** The selector an element is matched by: `#id`, else `.class.list`, else the tag name. */
export function selectorFor(tag: string, id: string, classList: string[]): string {
  if (id) {
    return `#${id}`;
  }
  return classList.length ? `.${classList.join(".")}` : tag;
}

/** Every element in the HTML, with the z-index/box numbers of the rule its selector matches. */
export function buildHtmlStructure(htmlText: string, rules: ZIndexRule[]): HtmlNode[] {
  const $ = load(htmlText);
  const nodes: HtmlNode[] = [];
  $("*").each((_, element) => {
    const tag = (element as Element).tagName;
    const id = $(element).attr("id") || "";
    // filter(Boolean): "".split(/\s+/) is [""], which used to turn every
    // class-less element's selector into "." so tag rules never matched.
    const classList = ($(element).attr("class") || "").split(/\s+/).filter(Boolean);
    const match = rules.find((r) => r.selector === selectorFor(tag, id, classList));
    const num = (v: string | undefined) => (match ? parseInt(v ?? "0", 10) : 0);
    const node = { tag, id, classList, zIndex: num(match?.value) } as HtmlNode;
    for (const key of Object.keys(BOX_PROPS) as BoxKey[]) {
      node[key] = num(match?.[key]);
    }
    nodes.push(node);
  });
  return nodes;
}
