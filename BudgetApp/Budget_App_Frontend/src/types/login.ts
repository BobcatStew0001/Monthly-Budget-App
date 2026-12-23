// What the login and new-user forms send to the API.
export interface AuthRequest {
  username: string;
  password: string;
}

// What the API sends back once someone is logged in.
export interface AuthUser {
  username: string;
}
