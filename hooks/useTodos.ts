import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';

export function useTodos() {
  const { user } = useAuth();
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);

  const getToken = async () => user?.getIdToken();

  const fetchTodos = useCallback(async () => {
    if (!user) return;
    try {
      const token = await getToken();
      const res = await fetch('/api/todos', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setTodos(data);
    } catch (err) {
      toast.error('Failed to load todos');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const addTodo = async (data: any) => {
    const token = await getToken();
    const res = await fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create');
    await fetchTodos();
    toast.success('Todo added!');
  };

  const updateTodo = async (id: string, data: any) => {
    const token = await getToken();
    const res = await fetch(`/api/todos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update');
    await fetchTodos();
    toast.success('Todo updated!');
  };

  const deleteTodo = async (id: string) => {
    const token = await getToken();
    const res = await fetch(`/api/todos/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete');
    await fetchTodos();
    toast.success('Todo deleted!');
  };

  const toggleTodo = (id: string, completed: boolean) =>
    updateTodo(id, { completed: !completed });

  useEffect(() => { fetchTodos(); }, [fetchTodos]);

  return { todos, loading, addTodo, updateTodo, deleteTodo, toggleTodo };
} 