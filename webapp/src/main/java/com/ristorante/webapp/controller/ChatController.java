package com.ristorante.webapp.controller;

import com.ristorante.webapp.dto.ChatRequest;
import com.ristorante.webapp.dto.ChatResponse;
import com.ristorante.webapp.service.ChatService;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @PostMapping
    public ChatResponse sendMessage(@RequestBody ChatRequest request) {
        return new ChatResponse(chatService.sendMessage(request.message()));
    }

    @PostMapping(path = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<ServerSentEvent<String>> streamMessage(@RequestBody ChatRequest request) {
        return chatService.streamMessage(request.message())
                .map(content -> ServerSentEvent.builder(content).build());
    }

    @PostMapping(path = "/with-file", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ChatResponse sendMessageWithFile(
            @RequestParam("message") String message,
            @RequestParam(value = "file", required = false) MultipartFile file) {
        return new ChatResponse(chatService.sendMessageWithFile(message, file));
    }
}
