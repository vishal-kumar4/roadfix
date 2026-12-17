import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";
test("Shop moderation, roles and private conversations", async () => {
  const server = spawn(process.execPath, ["server.js"], {
    env: {
      ...process.env,
      PORT: "5188",
      DATABASE_URL: "",
      DEMO_DIR: "memory://",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    await Promise.race([
      once(server.stdout, "data"),
      once(server, "exit").then(() => {
        throw Error("Startup failed");
      }),
    ]);
    async function client(role) {
      let cookie = "";
      async function send(path, data, status = 200) {
        const res = await fetch("http://127.0.0.1:5188/api/" + path, {
          method: data ? "POST" : "GET",
          headers: {
            cookie,
            "X-RoadFix": "1",
            "content-type": "application/json",
          },
          body: JSON.stringify(data),
        });
        const result = await res.json();
        assert.equal(res.status, status, JSON.stringify(result));
        if (res.headers.has("set-cookie"))
          cookie = res.headers.get("set-cookie").split(";")[0];
        return result;
      }
      if (role)
        await send("auth", {
          email: role + "@roadfix.test",
          password: "roadfix-demo",
        });
      return send;
    }
    const driver = await client("driver"),
      owner = await client("owner"),
      admin = await client("admin"),
      other = await client();
    await other("messages", undefined, 401);
    await other(
      "auth",
      {
        email: "a@demo.test",
        password: "12345678",
        register: true,
        name: "Other",
        role: "admin",
      },
      400,
    );
    await other("auth", {
      email: "a@demo.test",
      password: "12345678",
      register: true,
      name: "Other",
      role: "driver",
    });
    const shop = {
      name: "Test Garage",
      phone: "+910000000000",
      address: "Road 1",
      lat: 12,
      lng: 77,
      open: true,
      hours: "24 hours",
      services: ["Battery"],
      vehicles: ["Car"],
    };
    await driver("shops", shop, 403);
    const { id } = await owner("shops", shop);
    const visible = async () =>
      (await driver("shops")).some((s) => s.id === id);
    assert.equal(await visible(), false);
    await owner("status", { id, status: "approved" }, 403);
    await admin("status", { id, status: "approved" });
    assert.equal(await visible(), true);
    const uid = (await driver("me")).user.id;
    const data = { shop: id, driver: uid, body: "Flat tyre" };
    await driver("messages", data);
    assert.equal((await owner("messages"))[0].body, data.body);
    await other("messages", data, 403);
    assert.deepEqual(await other("messages"), []);
    await owner("messages", { ...data, body: "On my way" });
    assert.equal((await driver("messages"))[1].body, "On my way");
    await owner("shops", { ...shop, id, name: "Changed" });
    assert.equal(await visible(), false);
    await admin("status", { id, status: "suspended" });
    await owner("shops", { ...shop, id }, 403);
    await driver("messages", data, 403);
    const { id: created } = await admin("shops", {
      ...shop,
      ownerId: (await owner("me")).user.id,
    });
    await driver("users", undefined, 403);
    await admin("shops", { ...shop, id: created, name: "New name" });
    await driver("bookmark", { id: created, saved: true });
    await driver("rate", { id: created, stars: 4 });
    await driver("rate", { id: created, stars: 5 });
    const getShop = async () =>
      (await driver("shops")).find((s) => s.id === created);
    const entry = await getShop();
    assert.equal(entry.name, "New name");
    assert.equal(entry.votes, 1);
    assert.equal(entry.rating, 5);
    assert.equal(entry.saved, true);
    await admin("status", { id: created, status: "archived" });
    assert.equal(await getShop(), undefined);
    await admin("status", { id: created, status: "approved" });
    await admin("users", { id: (await owner("me")).user.id, disabled: true });
    assert.equal(await getShop(), undefined);
    await owner("shops", shop, 401);
    const added = await admin("users", {
      role: "owner",
      email: "test-owner@example.org",
      password: "test-test",
      name: "Account",
    });
    assert((await admin("users")).some((u) => u.id === added.id && !u.hash));
    await driver("logout", {});
    await driver("messages", undefined, 401);
  } finally {
    server.kill();
  }
});
