"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { z } from "zod";

type AuthResponse = {
  token?: string;
  accessToken?: string;
  user?: unknown;
  data?: unknown;
  [key: string]: unknown;
};

type FormValues = {
  name: string;
  email: string;
  password: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;
type TouchedFields = Partial<Record<keyof FormValues, boolean>>;

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const registerSchema = loginSchema.extend({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(60, "Name must be 60 characters or less.")
    .regex(/^[a-zA-Z\s'-]+$/, "Name can only contain letters, spaces, ' and -."),
});

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

export default function LoginPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [formValues, setFormValues] = useState<FormValues>({
    name: "",
    email: "",
    password: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<TouchedFields>({});
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function getErrorMessage(status: number) {
    if (status === 401 && !isSignUp) {
      return "Invalid credentials.";
    }

    if (status >= 500) {
      return "Something went wrong. Please try again.";
    }

    return "Please check your details and try again.";
  }

  function getValidationErrors(values: FormValues) {
    if (isSignUp) {
      const result = registerSchema.safeParse(values);

      if (result.success) {
        return {};
      }

      const fieldErrors = result.error.flatten().fieldErrors;

      return {
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      };
    }

    const result = loginSchema.safeParse(values);

    if (result.success) {
      return {};
    }

    const fieldErrors = result.error.flatten().fieldErrors;

    return {
      email: fieldErrors.email?.[0],
      password: fieldErrors.password?.[0],
    };
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    const nextValues = {
      ...formValues,
      [name]: value,
    };

    setFormValues(nextValues);
    setTouched({
      ...touched,
      [name]: true,
    });
    setErrors(getValidationErrors(nextValues));
  }

  function toggleMode() {
    setIsSignUp(!isSignUp);
    setMessage("");
    setErrors({});
    setTouched({});
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    const validation = isSignUp
      ? registerSchema.safeParse(formValues)
      : loginSchema.safeParse(formValues);

    if (!validation.success) {
      setErrors(getValidationErrors(formValues));
      setTouched(
        isSignUp
          ? { name: true, email: true, password: true }
          : { email: true, password: true },
      );
      return;
    }

    setIsLoading(true);

    const payload = isSignUp
      ? {
          name: formValues.name.trim(),
          email: formValues.email.trim(),
          password: formValues.password,
        }
      : {
          email: formValues.email.trim(),
          password: formValues.password,
        };

    if (!BASE_URL) {
      setMessage("Missing NEXT_PUBLIC_BASE_URL environment variable.");
      return;
    }

    const endpoint = isSignUp
      ? `${BASE_URL}/api/register`
      : `${BASE_URL}/api/login`;

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        setMessage(getErrorMessage(response.status));
        return;
      }

      const data = (await response.json()) as AuthResponse;
      const token = data.token ?? data.accessToken ?? "";

      localStorage.setItem("authToken", token);
      localStorage.setItem("authData", JSON.stringify(data));

      setFormValues({ name: "", email: "", password: "" });
      setErrors({});
      setTouched({});

      router.push("/profile");
    } catch {
      setMessage("Could not connect to the server.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-50 px-6 dark:bg-black">
      <form
        className="w-full max-w-sm space-y-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
        onSubmit={handleSubmit}
      >
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
            {isSignUp ? "Sign up" : "Login"}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {isSignUp
              ? "Create an account to get started."
              : "Enter your details to continue."}
          </p>
        </div>

        {isSignUp && (
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Name
            <input
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
              name="name"
              value={formValues.name}
              type="text"
              placeholder="Your name"
              onChange={handleInputChange}
              required
            />
            {touched.name && errors.name && (
              <span className="mt-1 block text-xs text-red-600 dark:text-red-400">
                {errors.name}
              </span>
            )}
          </label>
        )}

        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Email
          <input
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
            name="email"
            value={formValues.email}
            type="email"
            placeholder="you@example.com"
            onChange={handleInputChange}
            required
          />
          {touched.email && errors.email && (
            <span className="mt-1 block text-xs text-red-600 dark:text-red-400">
              {errors.email}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
          Password
          <input
            className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
            name="password"
            value={formValues.password}
            type="password"
            placeholder="Your password"
            onChange={handleInputChange}
            required
          />
          {touched.password && errors.password && (
            <span className="mt-1 block text-xs text-red-600 dark:text-red-400">
              {errors.password}
            </span>
          )}
        </label>

        <button
          className="w-full rounded-md bg-zinc-900 px-4 py-2 font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
          disabled={isLoading}
          type="submit"
        >
          {isLoading ? "Please wait..." : isSignUp ? "Sign up" : "Sign in"}
        </button>

        {message && (
          <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
            {message}
          </p>
        )}

        <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
          {isSignUp ? "Already have an account?" : "Need an account?"}{" "}
          <button
            className="font-medium text-zinc-900 underline underline-offset-4 dark:text-zinc-50"
            type="button"
            onClick={toggleMode}
          >
            {isSignUp ? "Login" : "Sign up"}
          </button>
        </p>
      </form>
    </main>
  );
}
