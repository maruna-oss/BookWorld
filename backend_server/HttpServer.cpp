#define _WINSOCK_DEPRECATED_NO_WARNINGS
#include "HttpServer.h"
#include <winsock2.h>
#include <ws2tcpip.h>
#include <iostream>
#include <sstream>
#include <algorithm>
#pragma comment(lib, "ws2_32.lib")

static std::string trim(const std::string& s) {
    size_t a = s.find_first_not_of(" \t\r\n");
    if (a == std::string::npos) return "";
    return s.substr(a, s.find_last_not_of(" \t\r\n") - a + 1);
}
static std::string jstr(const std::string& json, const std::string& key) {
    std::string pat = "\"" + key + "\"";
    size_t k = json.find(pat);
    if (k == std::string::npos) return "";
    size_t c = json.find(':', k + pat.size());
    if (c == std::string::npos) return "";
    size_t q = json.find('"', c + 1);
    if (q == std::string::npos) return "";
    std::string r;
    for (size_t i = q + 1; i < json.size(); ++i) {
        if (json[i] == '\\' && i + 1 < json.size()) {
            char n = json[++i];
            if (n == 'n') r += '\n';
            else if (n == 'r') r += '\r';
            else r += n;
        } else if (json[i] == '"') break;
        else r += json[i];
    }
    return r;
}

static std::string httpResp(int code, const std::string& st, const std::string& body) {
    return "HTTP/1.1 " + std::to_string(code) + " " + st + "\r\n"
           "Content-Type: application/json; charset=utf-8\r\n"
           "Access-Control-Allow-Origin: *\r\n"
           "Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\r\n"







           "Access-Control-Allow-Headers: Content-Type\r\n"
           "Content-Length: " + std::to_string(body.size()) + "\r\n"
           "Connection: close\r\n\r\n" + body;
}





HttpServer::HttpServer(Catalog& c, int p) : catalog(c), port(p) {}

void HttpServer::start() {
    WSADATA wsa;
    WSAStartup(MAKEWORD(2, 2), &wsa);
    SOCKET srv = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    int opt = 1;
    setsockopt(srv, SOL_SOCKET, SO_REUSEADDR, (char*)&opt, sizeof(opt));
    sockaddr_in addr{};
    addr.sin_family = AF_INET;
    addr.sin_addr.s_addr = INADDR_ANY;
    addr.sin_port = htons(port);
    if (bind(srv, (sockaddr*)&addr, sizeof(addr)) == SOCKET_ERROR) {
        std::cerr << "Port busy\n";
        return;
    }
    listen(srv, SOMAXCONN);
    std::cout << "Server running at http://localhost:" << port << "/api/books\n";
    while (true) {
        SOCKET cl = accept(srv, nullptr, nullptr);
        if (cl == INVALID_SOCKET) continue;
        std::string req;
        char buf[4096];
        int n;
        size_t hend = std::string::npos, clen = 0;
        while ((n = recv(cl, buf, sizeof(buf), 0)) > 0) {
            req.append(buf, n);
            if (hend == std::string::npos) {
                hend = req.find("\r\n\r\n");
                if (hend != std::string::npos) {
                    std::string lh = req.substr(0, hend);
                    std::transform(lh.begin(), lh.end(), lh.begin(), ::tolower);
                    size_t p = lh.find("content-length:");
                    if (p != std::string::npos) {
                        size_t e = lh.find("\r\n", p);
                        try { clen = std::stoul(trim(lh.substr(p + 15, e - p - 15))); } catch (...) {}
                    }
                }
            }
            if (hend != std::string::npos && req.size() >= hend + 4 + clen) break;
        }
        if (req.empty()) { closesocket(cl); continue; }
        std::istringstream rl(req.substr(0, req.find("\r\n")));
        std::string m, path;
 







       rl >> m >> path;
        std::string body = (hend != std::string::npos) ? req.substr(hend + 4) : "";
        std::string res;



        if (m == "OPTIONS") {
            res = httpResp(200, "OK", "{}");
        } else if (path == "/api/books" && m == "GET") {
            auto all = catalog.getAll();
            std::string j = "[";
            for (size_t i = 0; i < all.size(); ++i) {
                if (i > 0) j += ",";
                j += all[i].toJson();
            }
            res = httpResp(200, "OK", j + "]");
        } else if (path == "/api/books" && m == "POST") {
            Book in{0, trim(jstr(body,"title")), trim(jstr(body,"author")),
                    trim(jstr(body,"genre")), trim(jstr(body,"description")), trim(jstr(body,"cover"))};
            if (in.title.empty() || in.author.empty()) {
                res = httpResp(400, "Bad Request", "{\"error\":\"Title and author required\"}");
            } else {
                res = httpResp(201, "Created", catalog.addBook(in).toJson());
            }
        } else if (path.rfind("/api/books/", 0) == 0) {
            int id = 0;
            try { id = std::stoi(path.substr(11)); } catch (...) {}
            if (id <= 0) {
                res = httpResp(400, "Bad Request", "{\"error\":\"Invalid ID\"}");
            } else if (m == "GET") {
 





               Book b;
                if (catalog.getById(id, b)) res = httpResp(200, "OK", b.toJson());
                else res = httpResp(404, "Not Found", "{\"error\":\"Not found\"}");
            } else if (m == "PUT") {
                Book in{0, trim(jstr(body,"title")), trim(jstr(body,"author")),
                    




    trim(jstr(body,"genre")), trim(jstr(body,"description")), trim(jstr(body,"cover"))};
                Book upd;
                if (in.title.empty() || in.author.empty()) {
                    res = httpResp(400, "Bad Request", "{\"error\":\"Title and author required\"}");
 



               } else if (catalog.updateBook(id, in, upd)) {
                    res = httpResp(200, "OK", upd.toJson());
                } else {
                    res = httpResp(404, "Not Found", "{\"error\":\"Not found\"}");
 



               }
            } else if (m == "DELETE") {
                if (catalog.deleteBook(id)) res = httpResp(200, "OK", "{\"status\":\"deleted\"}");
 


               else res = httpResp(404, "Not Found", "{\"error\":\"Not found\"}");
            } else {
                res

 = httpResp(405, "Method Not Allowed", "{\"error\":\"Method not allowed\"}");
            }
        

} else {
            res = httpResp(404, "Not Found", "{\"error\":\"Not found\"}");
 

       }
        send(cl, res.c_str(), (int)res.size(), 0);
 

       closesocket(cl);
    }
}



