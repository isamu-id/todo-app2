"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Todo = {
  id: number;
  title: string;
  is_done: boolean;
  created_at: string;
};

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [userEmail, setUserEmail] = useState<string | null>(null);

  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState("");

  const isAuthed = useMemo(() => userEmail !== null, [userEmail]);

  useEffect(() => {
    // 初回: セッション確認
    supabase.auth.getSession().then(({ data }) => {
      setUserEmail(data.session?.user.email ?? null);
    });

    // 変更監視
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user.email ?? null);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthed) return;
    void loadTodos();
  }, [isAuthed]);

  async function loadTodos() {
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      alert(error.message);
      return;
    }
    setTodos((data ?? []) as Todo[]);
  }

  async function signUp() {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) return alert(error.message);
    alert("サインアップしました。確認メールが来る設定の場合は承認してください。");
  }

  async function signIn() {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return alert(error.message);
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) return alert(error.message);
    setTodos([]);
  }

  async function addTodo() {
    const title = newTitle.trim();
    if (!title) return;

    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return alert("ログインしてください");

    const { error } = await supabase.from("todos").insert({
      user_id: user.id,
      title,
    });

    if (error) return alert(error.message);

    setNewTitle("");
    await loadTodos();
  }

  async function toggleTodo(todo: Todo) {
    const { error } = await supabase
      .from("todos")
      .update({ is_done: !todo.is_done })
      .eq("id", todo.id);

    if (error) return alert(error.message);
    await loadTodos();
  }

  async function deleteTodo(id: number) {
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) return alert(error.message);
    await loadTodos();
  }

  return (
    <main style={{ maxWidth: 720, margin: "40px auto", padding: 16, fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Todo (Next.js + Supabase)</h1>

      {!isAuthed ? (
        <section style={{ border: "1px solid #ddd", borderRadius: 12, padding: 16 }}>
          <h2 style={{ fontSize: 18, marginBottom: 12 }}>ログイン / 新規登録</h2>
          <div style={{ display: "grid", gap: 8 }}>
            <input
              placeholder="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
            />
            <input
              placeholder="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={signIn} style={btnStyle}>
                ログイン
              </button>
              <button onClick={signUp} style={btnStyle}>
                新規登録
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ margin: "12px 0" }}>ログイン中: <b>{userEmail}</b></p>
            <button onClick={signOut} style={btnStyle}>ログアウト</button>
          </div>

          <section style={{ border: "1px solid #ddd", borderRadius: 12, padding: 16 }}>
            <h2 style={{ fontSize: 18, marginBottom: 12 }}>追加</h2>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="やること"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void addTodo();
                }}
                style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
              />
              <button onClick={addTodo} style={btnStyle}>追加</button>
            </div>
          </section>

          <section style={{ marginTop: 16 }}>
            <h2 style={{ fontSize: 18, marginBottom: 8 }}>一覧</h2>

            {todos.length === 0 ? (
              <p style={{ color: "#666" }}>まだTodoがありません</p>
            ) : (
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
                {todos.map((t) => (
                  <li
                    key={t.id}
                    style={{
                      border: "1px solid #ddd",
                      borderRadius: 12,
                      padding: 12,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                    }}
                  >
                    <label style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                      <input
                        type="checkbox"
                        checked={t.is_done}
                        onChange={() => void toggleTodo(t)}
                      />
                      <span style={{ textDecoration: t.is_done ? "line-through" : "none" }}>
                        {t.title}
                      </span>
                    </label>
                    <button onClick={() => void deleteTodo(t.id)} style={btnStyle}>
                      削除
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}

const btnStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #ccc",
  background: "white",
  cursor: "pointer",
};
