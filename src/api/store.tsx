"use client";
import _ from "lodash";
import {
    createContext,
    Dispatch,
    SetStateAction,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { fetchPokemonDetail, fetchTotal } from "./client";

type StoreType = {
    total: number;
    selectedId: number;
    pokeData: PokemonDetailType | null;
    /** ID vừa tải lỗi (null = không lỗi) */
    loadError: number | null;
};

type ContextType = {
    state: StoreType;
    setState: (state: StoreType) => void;
    nextPokemon: () => void;
    prevPokemon: () => void;
    goTo: (id: number) => void;
    /** Tải lại con đang chọn (sau khi lỗi) */
    retry: () => void;
};

const initialState: StoreType = {
    // Số species hiện tại, sẽ được cập nhật lại từ API.
    // Để đúng ngay từ đầu để link ?id=1000 không bị chặn trước khi API trả về.
    total: 1025,
    selectedId: 1,
    pokeData: null,
    loadError: null,
};

export const PokeContext = createContext<ContextType>({
    state: initialState,
    setState: _.noop as Dispatch<SetStateAction<StoreType>>,
} as ContextType);

// Đọc ?id=94 trên URL
const readUrlId = (): number | null => {
    if (typeof window === "undefined") return null;
    const id = Number(new URLSearchParams(window.location.search).get("id"));
    return Number.isInteger(id) && id >= 1 ? id : null;
};

const preloadImage = (src?: string) => {
    if (!src) return;
    const img = new Image();
    img.crossOrigin = "anonymous"; // khớp với request của usePokemonColor để dùng chung cache
    img.src = src;
};

export const PokeProvider = ({ children }: { children: React.ReactNode }): JSX.Element => {
    const [state, setState] = useState<StoreType>(initialState);

    // Cache theo id (lưu Promise để 2 lần gọi cùng lúc chỉ fetch 1 lần)
    const cacheRef = useRef(new Map<number, Promise<PokemonDetailType>>());
    // ID đang được yêu cầu mới nhất: response của con cũ về muộn sẽ bị bỏ qua
    const latestRequestedId = useRef(initialState.selectedId);
    const totalRef = useRef(initialState.total);
    const urlChecked = useRef(false);
    const fromPopState = useRef(false);

    const fetchPokemon = useCallback((id: number): Promise<PokemonDetailType> => {
        const cached = cacheRef.current.get(id);
        if (cached) return cached;
        const promise = fetchPokemonDetail(id);
        cacheRef.current.set(id, promise);
        promise.catch(() => cacheRef.current.delete(id)); // lỗi thì cho phép thử lại
        return promise;
    }, []);

    const prefetch = useCallback(
        (id: number) => {
            fetchPokemon(id)
                .then((data) => preloadImage(data.image))
                .catch(_.noop);
        },
        [fetchPokemon]
    );

    const getTotalCount = useCallback(async () => {
        try {
            const totalCount = await fetchTotal();
            totalRef.current = totalCount;
            setState((prevState) => ({ ...prevState, total: totalCount }));
        } catch (error) {
            console.error("Error fetching Pokemon count:", error);
        }
    }, []);

    const getPokemonData = useCallback(
        async (id: number) => {
            latestRequestedId.current = id;
            try {
                const data = await fetchPokemon(id);
                if (latestRequestedId.current !== id) return;
                setState((prevState) => ({ ...prevState, pokeData: data, loadError: null }));

                // Tải trước 2 con kế tiếp và 1 con trước đó: bấm next là có ngay
                const total = totalRef.current;
                [id + 1, id + 2, id - 1].forEach((n) => prefetch(((n - 1 + total) % total) + 1));
            } catch (error) {
                console.error("Error fetching Pokemon data:", error);
                if (latestRequestedId.current === id) {
                    setState((prevState) => ({ ...prevState, loadError: id }));
                }
            }
        },
        [fetchPokemon, prefetch]
    );

    const nextPokemon = useCallback(() => {
        setState((prevState) => ({
            ...prevState,
            selectedId: prevState.selectedId < prevState.total ? prevState.selectedId + 1 : 1,
        }));
    }, []);

    const prevPokemon = useCallback(() => {
        setState((prevState) => ({
            ...prevState,
            selectedId: prevState.selectedId > 1 ? prevState.selectedId - 1 : prevState.total,
        }));
    }, []);

    const goTo = useCallback((id: number) => {
        setState((prevState) =>
            id >= 1 && id <= prevState.total ? { ...prevState, selectedId: id } : prevState
        );
    }, []);

    const selectedIdRef = useRef(initialState.selectedId);
    selectedIdRef.current = state.selectedId;

    const retry = useCallback(() => {
        setState((prevState) => ({ ...prevState, loadError: null }));
        getPokemonData(selectedIdRef.current);
    }, [getPokemonData]);

    // ---- Đồng bộ URL (?id=94) ----
    // Lưu ý: effect này phải đứng trước effect fetch bên dưới
    useEffect(() => {
        const urlId = readUrlId();
        if (urlId && urlId !== initialState.selectedId) {
            setState((prevState) => ({ ...prevState, selectedId: urlId }));
        }

        const onPopState = () => {
            fromPopState.current = true;
            setState((prevState) => ({ ...prevState, selectedId: readUrlId() ?? 1 }));
        };
        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    useEffect(() => {
        // Back/Forward của trình duyệt: URL đã đúng sẵn, không push thêm
        if (fromPopState.current) {
            fromPopState.current = false;
            return;
        }
        // Đợi một chút: lướt nhanh qua 20 con chỉ tạo 1 mục lịch sử
        const timer = setTimeout(() => {
            const url = new URL(window.location.href);
            const current = url.searchParams.get("id");
            if (current === String(state.selectedId)) return;
            url.searchParams.set("id", String(state.selectedId));
            if (current === null) {
                // Lần đầu vào trang: thay URL, không tạo thêm mục lịch sử
                window.history.replaceState(window.history.state, "", url);
            } else {
                // state = null: Next 14.0 sẽ bỏ qua mục này khi Back (nếu có state lạ, Next sẽ reload trang)
                window.history.pushState(null, "", url);
            }
        }, 700);
        return () => clearTimeout(timer);
    }, [state.selectedId]);

    // Fetch total count when component mounts
    useEffect(() => {
        getTotalCount();
    }, [getTotalCount]);

    useEffect(() => {
        // Lần render đầu: nếu URL có id khác thì bỏ qua, đợi selectedId cập nhật rồi mới fetch
        if (!urlChecked.current) {
            urlChecked.current = true;
            const urlId = readUrlId();
            if (urlId && urlId !== state.selectedId) return;
        }
        getPokemonData(state.selectedId);
    }, [state.selectedId, getPokemonData]);

    const value = useMemo<ContextType>(
        () => ({
            state,
            setState,
            nextPokemon,
            prevPokemon,
            goTo,
            retry,
        }),
        [state, nextPokemon, prevPokemon, goTo, retry]
    );
    return <PokeContext.Provider value={value}>{children}</PokeContext.Provider>;
};

export const usePokeContext = () => useContext(PokeContext);
