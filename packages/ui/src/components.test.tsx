import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  AppShell,
  Badge,
  Dialog,
  EmptyState,
  Field,
  NavLink,
  Select,
  Skeleton,
  Spinner,
  Textarea,
  TextInput,
  isActive,
} from "./index";
import type { RenderLink } from "./index";

const html = (node: React.ReactNode) => renderToStaticMarkup(<>{node}</>);
const renderLink: RenderLink = ({ children, ...props }) => <a {...props}>{children}</a>;

describe("Field", () => {
  it("ties the label to the control", () => {
    const out = html(<Field label="Title">{(c) => <TextInput {...c} />}</Field>);
    const id = /<label for="([^"]+)"/.exec(out)?.[1];
    expect(id).toBeTruthy();
    expect(out).toContain(`id="${id}"`);
    expect(out).not.toContain("aria-invalid");
    expect(out).not.toContain("aria-describedby");
  });

  it("announces a hint and an error with the control and marks it invalid", () => {
    const out = html(
      <Field label="Name" hint="As on your card" error="Required">
        {(c) => <TextInput {...c} />}
      </Field>,
    );
    expect(out).toContain('aria-invalid="true"');
    const describedBy = /aria-describedby="([^"]+)"/.exec(out)?.[1] ?? "";
    expect(describedBy.split(" ")).toHaveLength(2);
    for (const id of describedBy.split(" ")) expect(out).toContain(`id="${id}"`);
    expect(out).toContain("As on your card");
    expect(out).toContain("Required");
  });

  it("works with a textarea and a select too", () => {
    expect(html(<Field label="Notes">{(c) => <Textarea {...c} />}</Field>)).toContain("<textarea");
    const select = html(
      <Field label="Priority">
        {(c) => (
          <Select {...c}>
            <option>Low</option>
          </Select>
        )}
      </Field>,
    );
    expect(select).toContain("<select");
    expect(select).toContain("Low");
  });
});

describe("Dialog", () => {
  it("renders a closed, named dialog until it is opened in the browser", () => {
    const out = html(
      <Dialog open={false} onClose={() => {}} label="Edit task">
        <p>inside</p>
      </Dialog>,
    );
    expect(out).toContain("<dialog");
    expect(out).toContain('aria-label="Edit task"');
    expect(out).not.toMatch(/<dialog[^>]*\sopen/);
  });
});

describe("display parts", () => {
  it("Badge keeps its words and picks a tone", () => {
    expect(html(<Badge tone="danger">High priority</Badge>)).toMatch(
      /text-danger[^>]*>High priority/,
    );
  });
  it("Spinner announces itself", () => {
    expect(html(<Spinner />)).toMatch(/role="status"[^>]*>.*Loading/);
  });
  it("Skeleton is hidden from screen readers", () => {
    expect(html(<Skeleton />)).toContain('aria-hidden="true"');
  });
  it("EmptyState shows title, description and action", () => {
    const out = html(
      <EmptyState title="Nothing yet" description="Add one" action={<button>Add</button>} />,
    );
    for (const text of ["Nothing yet", "Add one", "<button>Add</button>"])
      expect(out).toContain(text);
  });
});

describe("navigation", () => {
  it("isActive treats / as exact and others as a prefix", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/", "/all")).toBe(false);
    expect(isActive("/projects", "/projects/12")).toBe(true);
    expect(isActive("/projects", "/projects-old")).toBe(false);
  });

  it("NavLink marks the current page", () => {
    const on = html(<NavLink href="/all" label="All" active renderLink={renderLink} />);
    const off = html(<NavLink href="/all" label="All" active={false} renderLink={renderLink} />);
    expect(on).toContain('aria-current="page"');
    expect(off).not.toContain("aria-current");
  });
});

describe("AppShell", () => {
  const items = [
    { href: "/", label: "Home" },
    { href: "/settings", label: "Settings" },
  ];
  const out = html(
    <AppShell appName="Demo" items={items} currentPath="/settings" renderLink={renderLink}>
      <h1>Page</h1>
    </AppShell>,
  );

  it("has the skip link, a sidebar, a bottom bar, the phone menu and the main area", () => {
    expect(out).toContain('href="#main"');
    expect(out).toContain("<aside");
    expect(out).toContain('aria-label="Main"');
    expect(out).toContain('aria-label="Menu"');
    expect(out).toContain('aria-label="Open menu"');
    expect(out).toContain('<main id="main"');
    expect(out).toContain("<h1>Page</h1>");
  });

  it("shows the app name and marks the current page", () => {
    expect(out).toContain("Demo");
    // Only the Settings link is marked current (once in the sidebar, once in the menu, once in the bottom bar).
    expect(out.match(/aria-current="page"/g)).toHaveLength(3);
    expect(out).toMatch(/<a href="\/settings" aria-current="page"/);
    expect(out).not.toMatch(/<a href="\/" aria-current/);
  });

  it("puts extra sidebar content in the sidebar and the menu", () => {
    const withExtra = html(
      <AppShell
        appName="Demo"
        items={items}
        currentPath="/"
        renderLink={renderLink}
        sidebarExtra={() => <p>Projects</p>}
      >
        x
      </AppShell>,
    );
    expect(withExtra.match(/Projects/g)).toHaveLength(2);
  });
});

describe("React warnings", () => {
  it("rendering the shell logs no warning (for example a missing list key)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    html(
      <AppShell
        appName="Demo"
        items={[
          { href: "/", label: "Home" },
          { href: "/a", label: "A" },
        ]}
        currentPath="/"
        renderLink={renderLink}
      >
        x
      </AppShell>,
    );
    const calls = spy.mock.calls.map((c) => String(c[0]));
    spy.mockRestore();
    expect(calls).toEqual([]);
  });
});
