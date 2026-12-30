package com.medipos.backend.dto;

import org.springframework.data.domain.Page;

import java.util.List;

public class PageResponse<T> {

    private List<T> content;
    private int page;
    private int size;
    private long totalElements;
    private int totalPages;
    private boolean last;

    public PageResponse() {}

    public PageResponse(List<T> content, int page, int size, long totalElements) {
        this.content = content;
        this.page = page;
        this.size = size;
        this.totalElements = totalElements;
        this.totalPages = size > 0 ? (int) Math.ceil((double) totalElements / size) : 0;
        this.last = page + 1 >= this.totalPages;
    }

    public static <T> PageResponse<T> fromPage(Page<T> pageObj) {
        PageResponse<T> res = new PageResponse<>();
        res.setContent(pageObj.getContent());
        res.setPage(pageObj.getNumber());
        res.setSize(pageObj.getSize());
        res.setTotalElements(pageObj.getTotalElements());
        res.setTotalPages(pageObj.getTotalPages());
        res.setLast(pageObj.isLast());
        return res;
    }

    public static <T> PageResponse<T> paginateList(List<T> items, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int from = Math.min(safePage * safeSize, items.size());
        int to = Math.min(from + safeSize, items.size());
        return new PageResponse<>(items.subList(from, to), safePage, safeSize, items.size());
    }

    public List<T> getContent() { return content; }
    public void setContent(List<T> content) { this.content = content; }

    public int getPage() { return page; }
    public void setPage(int page) { this.page = page; }

    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }

    public long getTotalElements() { return totalElements; }
    public void setTotalElements(long totalElements) { this.totalElements = totalElements; }

    public int getTotalPages() { return totalPages; }
    public void setTotalPages(int totalPages) { this.totalPages = totalPages; }

    public boolean isLast() { return last; }
    public void setLast(boolean last) { this.last = last; }
}
