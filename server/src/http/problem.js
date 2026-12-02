const titles = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  409: "Conflict",
  413: "Payload Too Large",
  422: "Unprocessable Content",
  428: "Precondition Required",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

export function problemBody(status, code, detail, instance = "") {
  const body = {
    type: "about:blank",
    title: titles[status] || "Error",
    status,
    code,
    detail,
    error: detail,
  };
  if (instance) body.instance = instance;
  return body;
}

export function sendProblem(res, status, code, detail, req) {
  const body = problemBody(
    status,
    code,
    detail,
    req?.originalUrl || req?.url || "",
  );
  if (res.locals?.requestId) body.requestId = res.locals.requestId;
  res
    .status(status)
    .type("application/problem+json")
    .send(JSON.stringify(body));
}
