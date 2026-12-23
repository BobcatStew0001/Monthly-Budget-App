FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /source_code

COPY BudgetApp.csproj ./
RUN dotnet restore

COPY . .
RUN dotnet publish BudgetApp.csproj -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "BudgetApp.dll"]